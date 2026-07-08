import os
import unittest
import torch
import numpy as np

from dataset import LandsatTIRDataset, LandsatNpyDataset
from model import DualTaskGenerator, PatchGANDiscriminator
from train import SSIMLoss
from evaluate import calculate_psnr, calculate_ssim, calculate_fid_approx


class TestLandsat9Pipeline(unittest.TestCase):
    
    def setUp(self):
        # Setup temporary directories for dataset testing
        self.tir_dir = 'test_tir_dir'
        self.rgb_dir = 'test_rgb_dir'
        os.makedirs(self.tir_dir, exist_ok=True)
        os.makedirs(self.rgb_dir, exist_ok=True)
        
        # Create mock 256x256 image tiles
        for i in range(2):
            # Simulated 100m TIR image
            tir_dummy = np.random.randint(0, 255, (256, 256)).astype(np.uint8)
            # Simulated 100m RGB image
            rgb_dummy = np.random.randint(0, 255, (256, 256, 3)).astype(np.uint8)
            
            try:
                import cv2
                cv2.imwrite(os.path.join(self.tir_dir, f"tile_{i}.tif"), tir_dummy)
                cv2.imwrite(os.path.join(self.rgb_dir, f"tile_{i}.tif"), rgb_dummy)
            except ImportError:
                # Fallback saving
                np.save(os.path.join(self.tir_dir, f"tile_{i}.npy"), tir_dummy)
                np.save(os.path.join(self.rgb_dir, f"tile_{i}.npy"), rgb_dummy)

    def tearDown(self):
        # Clean up mock directories
        import shutil
        import gc
        gc.collect()
        if os.path.exists(self.tir_dir):
            try:
                shutil.rmtree(self.tir_dir)
            except Exception:
                pass
        if os.path.exists(self.rgb_dir):
            try:
                shutil.rmtree(self.rgb_dir)
            except Exception:
                pass

    def test_dataset_loader(self):
        """Test dataset normalization, shapes, and downsampling ratios."""
        dataset = LandsatTIRDataset(self.tir_dir, self.rgb_dir)
        self.assertEqual(len(dataset), 2)
        
        batch = dataset[0]
        tir_200m = batch['tir_200m']
        tir_100m = batch['tir_100m']
        rgb_100m = batch['rgb_100m']
        
        # Verify single channel for TIR images
        self.assertEqual(tir_200m.size(0), 1)
        self.assertEqual(tir_100m.size(0), 1)
        
        # Verify three channels for RGB images
        self.assertEqual(rgb_100m.size(0), 3)
        
        # Verify 2x spatial downsampling scale
        self.assertEqual(tir_200m.size(1), tir_100m.size(1) // 2)
        self.assertEqual(tir_200m.size(2), tir_100m.size(2) // 2)
        
        # Verify normalization ranges are scaled inside [-1, 1]
        self.assertTrue(torch.all(tir_200m >= -1.0) and torch.all(tir_200m <= 1.0))
        self.assertTrue(torch.all(tir_100m >= -1.0) and torch.all(tir_100m <= 1.0))
        self.assertTrue(torch.all(rgb_100m >= -1.0) and torch.all(rgb_100m <= 1.0))

    def test_model_generator_and_discriminator(self):
        """Test Dual-Task U-Net Generator output channels and Discriminator receptive patches."""
        generator = DualTaskGenerator()
        discriminator = PatchGANDiscriminator()
        
        # Simulated batch of low-resolution 200m inputs (Size: [Batch=2, Channel=1, H=128, W=128])
        lr_input = torch.randn(2, 1, 128, 128)
        
        # Forward pass through Generator
        hr_tir, hr_rgb = generator(lr_input)
        
        # Outputs should be upscaled by 2x (size 256x256)
        self.assertEqual(hr_tir.size(), torch.Size([2, 1, 256, 256]))
        self.assertEqual(hr_rgb.size(), torch.Size([2, 3, 256, 256]))
        
        # Concatenate outputs for discriminator input (4 channels)
        fake_pair = torch.cat([hr_tir, hr_rgb], dim=1)
        self.assertEqual(fake_pair.size(1), 4)
        
        # Forward pass through PatchGAN Discriminator
        pred = discriminator(fake_pair)
        
        # Output should be a spatial patch grid (PatchGAN output maps)
        self.assertEqual(pred.dim(), 4)
        self.assertEqual(pred.size(0), 2)
        self.assertEqual(pred.size(1), 1)

    def test_custom_ssim_loss(self):
        """Test custom SSIM Loss class computations."""
        criterion_ssim = SSIMLoss()
        img1 = torch.randn(2, 1, 64, 64)
        img2 = torch.randn(2, 1, 64, 64)
        
        loss = criterion_ssim(img1, img2)
        self.assertIsInstance(loss, torch.Tensor)
        self.assertEqual(loss.dim(), 0) # Scalar value
        
        # SSIM with identical images should output 0 loss
        loss_self = criterion_ssim(img1, img1)
        self.assertAlmostEqual(loss_self.item(), 0.0, places=4)

    def test_physics_conservation_constraint(self):
        """Test Physics-Informed Radiant Energy Conservation Loss."""
        # Simulated generator outputs (100m)
        fake_tir = torch.randn(2, 1, 64, 64)
        # Downscale by 2x using average pooling
        fake_tir_downscaled = torch.nn.functional.avg_pool2d(fake_tir, kernel_size=2, stride=2)
        
        # Reference low resolution inputs (200m)
        tir_200m = torch.randn(2, 1, 32, 32)
        
        criterion_l1 = torch.nn.L1Loss()
        loss_physics = criterion_l1(fake_tir_downscaled, tir_200m)
        
        self.assertIsInstance(loss_physics, torch.Tensor)
        self.assertEqual(loss_physics.dim(), 0)

    def test_metrics_evaluation(self):
        """Test PSNR, SSIM, and FID calculation boundary values."""
        # Generate perfect match tensors
        img1 = torch.ones(1, 64, 64)
        img2 = torch.ones(1, 64, 64)
        
        psnr_val = calculate_psnr(img1, img2)
        # Infinite PSNR for perfect reconstruction
        self.assertEqual(psnr_val, float('inf'))
        
        ssim_val = calculate_ssim(img1, img2)
        # Perfect structural similarity should be 1.0
        self.assertAlmostEqual(ssim_val, 1.0, places=4)
        
        # Test FID approximation
        real_feats = torch.randn(2, 3, 32, 32)
        fake_feats = torch.randn(2, 3, 32, 32)
        fid_val = calculate_fid_approx(real_feats, fake_feats)
        
        # FID score should be non-negative
        self.assertTrue(fid_val >= 0.0)

    def test_landsat_npy_dataset(self):
        """Test LandsatNpyDataset class on dummy numpy folders."""
        test_patches_dir = 'test_patches_dir'
        sample_dir = os.path.join(test_patches_dir, 'product_xyz', 'sample_000')
        os.makedirs(sample_dir, exist_ok=True)

        # Create mock npy arrays
        np.save(os.path.join(sample_path := sample_dir, 'tir_200m.npy'), np.random.rand(256, 256).astype(np.float32))
        np.save(os.path.join(sample_path, 'tir_100m_512.npy'), np.random.rand(512, 512).astype(np.float32))
        np.save(os.path.join(sample_path, 'rgb_100m_512.npy'), np.random.rand(3, 512, 512).astype(np.float32))

        try:
            dataset = LandsatNpyDataset(test_patches_dir)
            self.assertEqual(len(dataset), 1)
            sample = dataset[0]
            
            # Check shapes
            self.assertEqual(sample['tir_200m'].shape, (1, 256, 256))
            self.assertEqual(sample['tir_100m'].shape, (1, 512, 512))
            self.assertEqual(sample['rgb_100m'].shape, (3, 512, 512))
            
            # Check types
            self.assertTrue(isinstance(sample['tir_200m'], torch.Tensor))
        finally:
            # Clean up
            import shutil
            if os.path.exists(test_patches_dir):
                shutil.rmtree(test_patches_dir)


if __name__ == '__main__':
    unittest.main()

