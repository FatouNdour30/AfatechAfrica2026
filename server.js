require('dotenv').config();
const express = require('express');
const cors = require('cors');
const axios = require('axios');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public')); // Votre HTML/CSS/JS

// Liste des dons (en vrai, utilisez une DB : MongoDB, PostgreSQL)
let dons = [];

// 🔐 Endpoint : Initialiser un paiement (ex: Orange Money)
app.post('/api/init-paiement', async (req, res) => {
  const { nom, prenom, email, telephone, montant, methode } = req.body;

  // Validation
  if (!nom || !email || !telephone || !montant || !methode) {
    return res.status(400).json({ error: 'Tous les champs sont requis' });
  }

  if (montant < 1000) {
    return res.status(400).json({ error: 'Montant trop faible' });
  }

  try {
    // 🚀 SIMULATION : Appel API Orange Money / Wave
    // En vrai, vous appelez : 
    // - Orange Money : https://developer.orange.com/apis/payment-web-france/overview
    // - Wave : https://docs.waveapps.com

    console.log(`[PAIEMENT] Initiation pour ${montant} FCFA via ${methode}`);

    // Ici, vous lancez le paiement
    // Pour l'exemple, on simule un "checkout ID"
    const checkoutId = `chk_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    // Sauvegarde temporaire
    dons.push({
      id: checkoutId,
      nom,
      prenom,
      email,
      telephone,
      montant,
      methode,
      statut: 'en_attente',
      date: new Date().toISOString()
    });

    // ✅ Réponse : rediriger vers le paiement
    res.json({
      success: true,
      message: 'Paiement initié',
      checkout_id: checkoutId,
      redirect_url: `/paiement?checkout=${checkoutId}` // Page de confirmation
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// 🔁 Webhook (Orange Money appelle VOTRE serveur quand le paiement est fait)
app.post('/webhook/orange-money', async (req, res) => {
  const { transaction_id, amount, status, phone } = req.body;

  if (status === 'SUCCESS' && amount >= 1000) {
    // 🔍 Trouver le don en attente
    const don = dons.find(d => d.telephone.replace(/\D/g, '') === phone.replace(/\D/g, ''));
    if (don && don.statut === 'en_attente') {
      don.statut = 'confirmé';
      don.transaction_id = transaction_id;

      console.log(`✅ Paiement confirmé pour ${don.montant} FCFA (${don.nom})`);
    }
  }

  res.status(200).send('OK');
});

// 📊 API : Liste des dons (statistiques)
app.get('/api/dons', (req, res) => {
  const total = dons
    .filter(d => d.statut === 'confirmé')
    .reduce((sum, d) => sum + d.montant, 0);

  res.json({
    total: total,
    count: dons.filter(d => d.statut === 'confirmé').length,
    dons: dons.filter(d => d.statut === 'confirmé')
  });
});

// 🏁 Démarrage
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Serveur AFATECH en ligne sur http://localhost:${PORT}`);
});