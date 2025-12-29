import torch
import torch.nn as nn
import torch.nn.functional as F

class Encoder(nn.Module):
    def __init__(self, input_dim, hidden_dim, latent_dim, num_layers=1):
        super(Encoder, self).__init__()
        self.lstm = nn.LSTM(input_dim, hidden_dim, num_layers, batch_first=True)
        self.fc_mu = nn.Linear(hidden_dim, latent_dim)
        self.fc_logvar = nn.Linear(hidden_dim, latent_dim)

    def forward(self, x):
        # x: (batch, seq_len, input_dim)
        _, (h_n, _) = self.lstm(x) # h_n: (num_layers, batch, hidden_dim)
        h_last = h_n[-1] # Take last layer's hidden state
        mu = self.fc_mu(h_last)
        logvar = self.fc_logvar(h_last)
        return mu, logvar

class Decoder(nn.Module):
    def __init__(self, latent_dim, hidden_dim, output_dim, seq_len, num_layers=1):
        super(Decoder, self).__init__()
        self.seq_len = seq_len
        self.decoder_lstm = nn.LSTM(latent_dim, hidden_dim, num_layers, batch_first=True)
        self.fc_out = nn.Linear(hidden_dim, output_dim)

    def forward(self, z):
        # z: (batch, latent_dim)
        # Repeat z for each time step: (batch, seq_len, latent_dim)
        x_repeated = z.unsqueeze(1).repeat(1, self.seq_len, 1)
        
        output, _ = self.decoder_lstm(x_repeated) # (batch, seq_len, hidden_dim)
        reconstruction = self.fc_out(output) # (batch, seq_len, output_dim)
        return reconstruction

class LSTM_VAE(nn.Module):
    def __init__(self, input_dim, hidden_dim=64, latent_dim=10, seq_len=50):
        super(LSTM_VAE, self).__init__()
        self.encoder = Encoder(input_dim, hidden_dim, latent_dim)
        self.decoder = Decoder(latent_dim, hidden_dim, input_dim, seq_len)

    def reparameterize(self, mu, logvar):
        std = torch.exp(0.5 * logvar)
        eps = torch.randn_like(std)
        return mu + eps * std

    def forward(self, x):
        mu, logvar = self.encoder(x)
        z = self.reparameterize(mu, logvar)
        reconstruction = self.decoder(z)
        return reconstruction, mu, logvar

    def get_latent_embedding(self, x):
        mu, _ = self.encoder(x)
        return mu

if __name__ == "__main__":
    # Test model
    input_dim = 21
    seq_len = 50
    batch_size = 32
    model = LSTM_VAE(input_dim=input_dim, seq_len=seq_len)
    
    x = torch.randn(batch_size, seq_len, input_dim)
    recon, mu, var = model(x)
    print(f"Input shape: {x.shape}")
    print(f"Output shape: {recon.shape}")
    print(f"Latent shape: {mu.shape}")
