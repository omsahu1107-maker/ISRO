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

class UNetColorizerGenerator(nn.Module):
    """
    U-Net Generator for Satellite Image Colorization.
    Accepts 3-channel input:
      - Channel 0: Grayscale satellite image (base optical structure)
      - Channel 1: Panchromatic image (high-frequency detail)
      - Channel 2: SAR grayscale image (radar surface roughness / building boundaries)
    Outputs 3-channel output:
      - RGB colorized satellite image
    """
    def __init__(self, in_channels=3, out_channels=3):
        super(UNetColorizerGenerator, self).__init__()
        
        # Encoder Blocks
        self.enc1 = nn.Sequential(
            nn.Conv2d(in_channels, 64, kernel_size=4, stride=2, padding=1),
            nn.LeakyReLU(0.2, inplace=True)
        ) # [B, 64, H/2, W/2]
        self.enc2 = UNetBlock(64, 128, downsample=True)   # [B, 128, H/4, W/4]
        self.enc3 = UNetBlock(128, 256, downsample=True)  # [B, 256, H/8, W/8]
        self.enc4 = UNetBlock(256, 512, downsample=True)  # [B, 512, H/16, W/16]
        self.enc5 = UNetBlock(512, 512, downsample=True)  # [B, 512, H/32, W/32]
        
        # Decoder Blocks with skip connections
        self.dec_up1 = UNetBlock(512, 512, downsample=False, use_dropout=True)       # Skip with enc4
        self.dec_up2 = UNetBlock(512 + 512, 256, downsample=False, use_dropout=True)  # Skip with enc3
        self.dec_up3 = UNetBlock(256 + 256, 128, downsample=False)                   # Skip with enc2
        self.dec_up4 = UNetBlock(128 + 128, 64, downsample=False)                    # Skip with enc1
        self.dec_up5 = nn.Sequential(
            nn.ConvTranspose2d(64 + 64, 32, kernel_size=4, stride=2, padding=1, bias=False), # [B, 32, H, W]
            nn.BatchNorm2d(32),
            nn.ReLU(inplace=True),
            nn.Conv2d(32, out_channels, kernel_size=3, padding=1),
            nn.Tanh() # Normalizes output to [-1, 1] matching real RGB distribution
        )

    def forward(self, x):
        # Encoding
        e1 = self.enc1(x)
        e2 = self.enc2(e1)
        e3 = self.enc3(e2)
        e4 = self.enc4(e3)
        e5 = self.enc5(e4)

        # Decoding with skips
        d1 = self.dec_up1(e5)
        d2 = self.dec_up2(torch.cat([d1, e4], dim=1))
        d3 = self.dec_up3(torch.cat([d2, e3], dim=1))
        d4 = self.dec_up4(torch.cat([d3, e2], dim=1))
        out = self.dec_up5(torch.cat([d4, e1], dim=1))

        return out

class PatchGANColorizerDiscriminator(nn.Module):
    """
    PatchGAN Discriminator classifying local patches of satellite images
    as real or generated to enforce realistic coloring and structural preservation.
    """
    def __init__(self, in_channels=6): # takes concat of Input (3ch) + Target/Generated RGB (3ch) = 6ch
        super(PatchGANColorizerDiscriminator, self).__init__()
        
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
            
            nn.Conv2d(512, 1, kernel_size=4, stride=1, padding=1)
        )

    def forward(self, x):
        return self.model(x)
