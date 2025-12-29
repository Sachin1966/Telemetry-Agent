import torch
import torch.optim as optim
import torch.nn.functional as F
import os

class Trainer:
    def __init__(self, model, learning_rate=0.001, save_dir="./checkpoints"):
        self.device = torch.device("cuda" if torch.cuda.is_available() else "mps" if torch.backends.mps.is_available() else "cpu")
        print(f"Trainer initialized on device: {self.device}")
        
        self.model = model.to(self.device)
        self.optimizer = optim.Adam(model.parameters(), lr=learning_rate)
        self.save_dir = save_dir
        self.scaler = torch.amp.GradScaler('cuda') if self.device.type == 'cuda' else None
        
        if not os.path.exists(save_dir):
            os.makedirs(save_dir)
        
    def loss_function(self, recon_x, x, mu, logvar):
        # Reconstruction loss (MSE)
        MSE = F.mse_loss(recon_x, x, reduction='sum')
        
        # KL Divergence
        # 0.5 * sum(1 + log(sigma^2) - mu^2 - sigma^2)
        KLD = -0.5 * torch.sum(1 + logvar - mu.pow(2) - logvar.exp())

        return MSE + KLD, MSE, KLD

    def train_step(self, batch_data):
        self.model.train()
        
        # Convert to tensor and move to device
        x = torch.FloatTensor(batch_data).to(self.device)
        
        self.optimizer.zero_grad()
        
        # Mixed Precision Training
        if self.scaler:
            with torch.amp.autocast('cuda'):
                recon_x, mu, logvar = self.model(x)
                loss, mse, kld = self.loss_function(recon_x, x, mu, logvar)
            
            self.scaler.scale(loss).backward()
            self.scaler.step(self.optimizer)
            self.scaler.update()
        else:
            # Standard Precision (CPU/MPS)
            recon_x, mu, logvar = self.model(x)
            loss, mse, kld = self.loss_function(recon_x, x, mu, logvar)
            loss.backward()
            self.optimizer.step()
        
        return loss.item(), mse.item(), kld.item()

    def save_checkpoint(self, filename="model_checkpoint.pth"):
        path = os.path.join(self.save_dir, filename)
        torch.save(self.model.state_dict(), path)
        # print(f"Model saved to {path}") # Reduce partial noise

    def load_checkpoint(self, filename="model_checkpoint.pth"):
        path = os.path.join(self.save_dir, filename)
        if os.path.exists(path):
            self.model.load_state_dict(torch.load(path))
            print(f"Model loaded from {path}")
        else:
            print("No checkpoint found, starting from scratch.")
