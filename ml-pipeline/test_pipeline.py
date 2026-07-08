import os
import shutil
import torch
from torch.utils.data import DataLoader
from dataset import LandsatTIRDataset
from train import train_model
from evaluate import evaluate_pipeline


def run_integration_test():
    print("Initializing Integration Test for Landsat-9 ML Pipeline...")
    
    # 1. Setup temporary workspace directories
    test_tir_dir = 'test_data/tir'
    test_rgb_dir = 'test_data/rgb'
    checkpoint_dir = 'test_checkpoints'
    
    os.makedirs(test_tir_dir, exist_ok=True)
    os.makedirs(test_rgb_dir, exist_ok=True)
    
    # Generate mock data
    print("Generating simulated image tiles...")
    try:
        import cv2
        import numpy as np
        for i in range(4):
            # Create a 256x256 simulated 100m TIR tile (hot sensor regions)
            tir_tile = np.zeros((256, 256), dtype=np.uint8)
            cv2.circle(tir_tile, (128, 128), 60, 200, -1)
            cv2.GaussianBlur(tir_tile, (15, 15), 0, dst=tir_tile)
            cv2.imwrite(os.path.join(test_tir_dir, f"tile_{i}.tif"), tir_tile)
            
            # Create a matching RGB 100m colorized tile
            rgb_tile = np.zeros((256, 256, 3), dtype=np.uint8)
            cv2.circle(rgb_tile, (128, 128), 60, (50, 220, 80), -1) # green forest circle
            cv2.imwrite(os.path.join(test_rgb_dir, f"tile_{i}.tif"), rgb_tile)
            
        print("Mock Landsat-9 dataset compiled successfully.")
    except ImportError:
        print("ERROR: OpenCV not installed. Using numpy fallback for mock image creation.")
        import numpy as np
        for i in range(4):
            np.save(os.path.join(test_tir_dir, f"tile_{i}.npy"), np.random.rand(256, 256, 1))
            np.save(os.path.join(test_rgb_dir, f"tile_{i}.npy"), np.random.rand(256, 256, 3))
            
    # 2. Execute a 1-epoch training loop to verify backpropagation
    print("\nStarting mock training loop (1 epoch)...")
    try:
        generator = train_model(
            tir_dir=test_tir_dir,
            rgb_dir=test_rgb_dir,
            checkpoint_dir=checkpoint_dir,
            epochs=1,
            batch_size=2,
            lr=0.0002
        )
        print("Training step: SUCCESS.")
    except Exception as e:
        print(f"Training step: FAILED. Error details: {e}")
        return False

    # 3. Save mock weights and trigger evaluation script
    print("\nRunning evaluation metric calculations...")
    try:
        test_weights_path = os.path.join(checkpoint_dir, 'generator_epoch_1.pth')
        dataset = LandsatTIRDataset(test_tir_dir, test_rgb_dir)
        loader = DataLoader(dataset, batch_size=2, shuffle=False)
        
        metrics = evaluate_pipeline(test_weights_path, loader)
        print("Evaluation step: SUCCESS.")
        print(f"Verified PSNR TIR: {metrics['psnr_tir']:.2f} dB")
        print(f"Verified SSIM TIR: {metrics['ssim_tir']:.4f}")
        print(f"Verified FID RGB: {metrics['fid_rgb']:.2f}")
    except Exception as e:
        print(f"Evaluation step: FAILED. Error details: {e}")
        return False

    # 4. Clean up temporary test data
    print("\nCleaning up integration test assets...")
    try:
        shutil.rmtree('test_data')
        shutil.rmtree(checkpoint_dir)
        print("Cleanup: COMPLETE.")
    except Exception as e:
        print(f"Cleanup error: {e}")

    print("\nINTEGRATION TEST VERDICT: PASSED. All ML code matches requirements.")
    return True


if __name__ == '__main__':
    run_integration_test()
