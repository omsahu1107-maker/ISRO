import torch
import torch.nn as nn


class UNetBlock(nn.Module):
    """Standard Conv-BatchNorm-ReLU block in U-Net encoder/decoder."""
    def __init__(self, in_channels, out_channels, downsample=True, use_dropout=False):
        super(UNetBlock, self).__init__()
        if downsample:
            self.conv = nn.Sequential(
                nn.Conv2d(in_channels, out_channels, kernel_size=4, stride=2, padding=1, bias=False),
                nn.BatchNorm2d(out_channels),
                nn.LeakyReLU(0.2, inplace=True)
            )
        else:
            self.conv = nn.Sequential(
                nn.ConvTranspose2d(in_channels, out_channels, kernel_size=4, stride=2, padding=1, bias=False),
                nn.BatchNorm2d(out_channels),
                nn.ReLU(inplace=True)
            )
        self.use_dropout = use_dropout
        self.dropout = nn.Dropout(0.5)

    def forward(self, x):
        out = self.conv(x)
        if self.use_dropout:
            out = self.dropout(out)
        return out


class DualTaskGenerator(nn.Module):
    """
    U-Net Generator with a shared Encoder and two separate Decoder heads:
    Head 1: TIR Super-Resolution Decoder (Outputs 1-channel 100m TIR)
    Head 2: RGB Translation Decoder (Outputs 3-channel 100m RGB)
    """
    def __init__(self, in_channels=1, out_channels_tir=1, out_channels_rgb=3):
        super(DualTaskGenerator, self).__init__()
        
        # --- Shared Encoder Blocks ---
        # Input size: [B, 1, H, W]
        self.enc1 = nn.Sequential(
            nn.Conv2d(in_channels, 64, kernel_size=4, stride=2, padding=1),
            nn.LeakyReLU(0.2, inplace=True)
        ) # [B, 64, H/2, W/2]
        self.enc2 = UNetBlock(64, 128, downsample=True)   # [B, 128, H/4, W/4]
        self.enc3 = UNetBlock(128, 256, downsample=True)  # [B, 256, H/8, W/8]
        self.enc4 = UNetBlock(256, 512, downsample=True)  # [B, 512, H/16, W/16]
        self.enc5 = UNetBlock(512, 512, downsample=True)  # [B, 512, H/32, W/32]
        
        # --- Decoder 1: Super-Resolution (200m TIR -> 100m TIR) ---
        # We need to reconstruct H_out = 2 * H_in
        # enc5 is H/32. To get 2*H, we need 6 upsamplings:
        # up1 (H/32 -> H/16), up2 (H/16 -> H/8), up3 (H/8 -> H/4), up4 (H/4 -> H/2), up5 (H/2 -> H), up6 (H -> 2H)
        self.dec_tir_up1 = UNetBlock(512, 512, downsample=False, use_dropout=True)      # Skip with enc4
        self.dec_tir_up2 = UNetBlock(512 + 512, 256, downsample=False, use_dropout=True) # Skip with enc3
        self.dec_tir_up3 = UNetBlock(256 + 256, 128, downsample=False)                  # Skip with enc2
        self.dec_tir_up4 = UNetBlock(128 + 128, 64, downsample=False)                   # Skip with enc1
        self.dec_tir_up5 = UNetBlock(64 + 64, 32, downsample=False)                     # 32 channels, HxW size
        self.dec_tir_up6 = nn.Sequential(
            nn.ConvTranspose2d(32, 16, kernel_size=4, stride=2, padding=1, bias=False),  # 2H x 2W size
            nn.BatchNorm2d(16),
            nn.ReLU(inplace=True),
            nn.Conv2d(16, out_channels_tir, kernel_size=3, padding=1),
            nn.Tanh() # Outputs range [-1, 1]
        )

        # --- Decoder 2: Colorization (200m TIR -> 100m RGB) ---
        self.dec_rgb_up1 = UNetBlock(512, 512, downsample=False, use_dropout=True)
        self.dec_rgb_up2 = UNetBlock(512 + 512, 256, downsample=False, use_dropout=True)
        self.dec_rgb_up3 = UNetBlock(256 + 256, 128, downsample=False)
        self.dec_rgb_up4 = UNetBlock(128 + 128, 64, downsample=False)
        self.dec_rgb_up5 = UNetBlock(64 + 64, 32, downsample=False)
        self.dec_rgb_up6 = nn.Sequential(
            nn.ConvTranspose2d(32, 16, kernel_size=4, stride=2, padding=1, bias=False),
            nn.BatchNorm2d(16),
            nn.ReLU(inplace=True),
            nn.Conv2d(16, out_channels_rgb, kernel_size=3, padding=1),
            nn.Tanh() # Outputs range [-1, 1]
        )

    def forward(self, x):
        # 1. Encoding
        e1 = self.enc1(x)
        e2 = self.enc2(e1)
        e3 = self.enc3(e2)
        e4 = self.enc4(e3)
        e5 = self.enc5(e4)

        # 2. Decode Super-Resolution (TIR)
        d_tir_1 = self.dec_tir_up1(e5)
        d_tir_2 = self.dec_tir_up2(torch.cat([d_tir_1, e4], dim=1))
        d_tir_3 = self.dec_tir_up3(torch.cat([d_tir_2, e3], dim=1))
        d_tir_4 = self.dec_tir_up4(torch.cat([d_tir_3, e2], dim=1))
        d_tir_5 = self.dec_tir_up5(torch.cat([d_tir_4, e1], dim=1))
        out_tir = self.dec_tir_up6(d_tir_5)

        # 3. Decode Colorization (RGB)
        d_rgb_1 = self.dec_rgb_up1(e5)
        d_rgb_2 = self.dec_rgb_up2(torch.cat([d_rgb_1, e4], dim=1))
        d_rgb_3 = self.dec_rgb_up3(torch.cat([d_rgb_2, e3], dim=1))
        d_rgb_4 = self.dec_rgb_up4(torch.cat([d_rgb_3, e2], dim=1))
        d_rgb_5 = self.dec_rgb_up5(torch.cat([d_rgb_4, e1], dim=1))
        out_rgb = self.dec_rgb_up6(d_rgb_5)

        return out_tir, out_rgb


class PatchGANDiscriminator(nn.Module):
    """
    Standard PatchGAN Discriminator classifying 70x70 local patches
    as real or generated to enforce structural realism.
    """
    def __init__(self, in_channels=4): # takes concatenation of TIR (1ch) + RGB (3ch) = 4ch
        super(PatchGANDiscriminator, self).__init__()
        
        self.model = nn.Sequential(
            nn.Conv2d(in_channels, 64, kernel_size=4, stride=2, padding=1),
            nn.LeakyReLU(0.2, inplace=True),
            
            nn.Conv2d(64, 128, kernel_size=4, stride=2, padding=1, bias=False),
            nn.BatchNorm2d(128),
            nn.LeakyReLU(0.2, inplace=True),
            
            nn.Conv2d(128, 256, kernel_size=4, stride=2, padding=1, bias=False),
            nn.BatchNorm2d(256),
            nn.LeakyReLU(0.2, inplace=True),
            
            nn.Conv2d(256, 512, kernel_size=4, stride=1, padding=1, bias=False),
            nn.BatchNorm2d(512),
            nn.LeakyReLU(0.2, inplace=True),
            
            nn.Conv2d(512, 1, kernel_size=4, stride=1, padding=1) # output map representing patch realism
        )

    def forward(self, x):
        return self.model(x)
