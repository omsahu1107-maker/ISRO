import unittest
import torch
import torch.nn as nn
from colorizer_model import UNetColorizerGenerator, PatchGANColorizerDiscriminator

class TestSatelliteColorizerModel(unittest.TestCase):
    
    def test_generator_shapes(self):
        """Test generator forward pass with standard 256x256 satellite bands."""
        generator = UNetColorizerGenerator()
        
        # Batch of size 2, 3 channels (Grayscale, Pan, SAR), 256x256 resolution
        mock_input = torch.randn(2, 3, 256, 256)
        
        # Forward pass
        output_rgb = generator(mock_input)
        
        # Output should be a 3-channel RGB image of the same resolution
        self.assertEqual(output_rgb.size(), torch.Size([2, 3, 256, 256]))
        
        # Output values should be bounded by Tanh to [-1, 1]
        self.assertTrue(torch.all(output_rgb >= -1.0) and torch.all(output_rgb <= 1.0))

    def test_discriminator_shapes(self):
        """Test discriminator receptive field classification."""
        discriminator = PatchGANColorizerDiscriminator()
        
        # Concatenated image pairs: 3 channels input + 3 channels target RGB = 6 channels
        mock_pair = torch.randn(2, 6, 256, 256)
        
        # Forward pass
        prediction = discriminator(mock_pair)
        
        # Output should be a spatial grid of patch realism classifications (4D Tensor)
        self.assertEqual(prediction.dim(), 4)
        self.assertEqual(prediction.size(0), 2)
        self.assertEqual(prediction.size(1), 1)

    def test_loss_propagation(self):
        """Test standard reconstruction and adversarial loss backpropagation through the model."""
        generator = UNetColorizerGenerator()
        discriminator = PatchGANColorizerDiscriminator()
        
        mock_input = torch.randn(2, 3, 128, 128) # 128x128 resolution for fast backprop test
        mock_target = torch.randn(2, 3, 128, 128)
        
        # 1. Generator forward pass
        fake_rgb = generator(mock_input)
        
        # 2. Discriminator training loss calculation
        real_pair = torch.cat([mock_input, mock_target], dim=1)
        fake_pair = torch.cat([mock_input, fake_rgb.detach()], dim=1)
        
        pred_real = discriminator(real_pair)
        pred_fake = discriminator(fake_pair)
        
        criterion_gan = nn.MSELoss()
        loss_d_real = criterion_gan(pred_real, torch.ones_like(pred_real))
        loss_d_fake = criterion_gan(pred_fake, torch.zeros_like(pred_fake))
        loss_d = (loss_d_real + loss_d_fake) * 0.5
        
        # Backprop through discriminator
        loss_d.backward()
        
        # 3. Generator training loss calculation
        fake_pair_g = torch.cat([mock_input, fake_rgb], dim=1)
        pred_fake_g = discriminator(fake_pair_g)
        
        # Adversarial target (fool discriminator)
        loss_g_gan = criterion_gan(pred_fake_g, torch.ones_like(pred_fake_g))
        
        # L1 reconstruction target
        criterion_l1 = nn.L1Loss()
        loss_g_l1 = criterion_l1(fake_rgb, mock_target)
        
        loss_g = loss_g_gan + 10.0 * loss_g_l1
        
        # Backprop through generator
        loss_g.backward()
        
        self.assertTrue(loss_g.item() > 0)
        self.assertTrue(loss_d.item() > 0)

if __name__ == '__main__':
    unittest.main()
