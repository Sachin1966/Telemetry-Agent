import torch
import numpy as np

class Generator:
    def __init__(self, model):
        self.model = model

    def sample_latent_and_generate(self, batch_size=1):
        """Generates a batch of synthetic data by sampling from N(0, I)."""
        self.model.eval()
        with torch.no_grad():
            # Sample z from standard normal distribution
            # Get latent dim from the model's encoder output layer size
            latent_dim = self.model.encoder.fc_mu.out_features
            z = torch.randn(batch_size, latent_dim)
            
            # Decode
            generated_data = self.model.decoder(z)
            
        return generated_data.numpy()

    def generate_from_latent(self, z_vector):
        """Generates data from a specific latent vector."""
        self.model.eval()
        with torch.no_grad():
            z = torch.FloatTensor(z_vector)
            if z.dim() == 1:
                z = z.unsqueeze(0)
            
            generated_data = self.model.decoder(z)
            
        return generated_data.numpy()
