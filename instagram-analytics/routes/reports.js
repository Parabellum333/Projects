const express = require('express');
const router = express.Router();
const PDFDocument = require('pdfkit');
const moment = require('moment');
const path = require('path');
const fs = require('fs');
const Account = require('../models/Account');
const Insight = require('../models/Insight');
const Report = require('../models/Report');
const { ensureAuthenticated, loadAccount } = require('../middleware/auth');

// Aplică middleware pentru toate rutele
router.use(ensureAuthenticated);
router.use(loadAccount);

// Asigură-te că directorul reports există
const reportsDir = path.join(__dirname, '..', 'public', 'reports');
if (!fs.existsSync(reportsDir)) {
  fs.mkdirSync(reportsDir, { recursive: true });
}

// Pagina de rapoarte
router.get('/', (req, res) => {
  const accountId = req.session.accountId;
  
  Report.getByAccount(accountId, (err, reports) => {
    if (err) {
      console.error('Eroare la obținerea rapoartelor:', err);
      reports = [];
    }
    
    res.render('reports', {
      title: 'Rapoarte',
      account: req.account,
      reports,
      period: req.query.period || 'weekly'
    });
  });
});

// Generează raport PDF
router.post('/generate', async (req, res) => {
  try {
    const accountId = req.session.accountId;
    const account = req.account;
    const periodType = req.body.period || 'weekly';
    
    // Calculează perioada
    let startDate, endDate;
    const now = moment();
    
    if (periodType === 'weekly') {
      endDate = now.format('YYYY-MM-DD');
      startDate = now.subtract(7, 'days').format('YYYY-MM-DD');
    } else {
      endDate = now.format('YYYY-MM-DD');
      startDate = now.subtract(1, 'month').format('YYYY-MM-DD');
    }

    // Obține insights pentru perioadă
    const insights = await new Promise((resolve, reject) => {
      Insight.getByPeriod(accountId, startDate, endDate, (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });

    // Obține metrics agregate
    const metrics = await new Promise((resolve, reject) => {
      Insight.getAggregated(accountId, startDate, endDate, (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });

    // Generează PDF
    const fileName = `report_${account.username}_${periodType}_${moment().format('YYYYMMDD_HHmmss')}.pdf`;
    const filePath = path.join(reportsDir, fileName);
    
    await generatePDF(filePath, {
      account,
      periodType,
      startDate,
      endDate,
      insights,
      metrics
    });

    // Salvează raportul în baza de date
    const relativePath = `/reports/${fileName}`;
    await new Promise((resolve, reject) => {
      Report.create({
        account_id: accountId,
        report_type: periodType,
        period_start: startDate,
        period_end: endDate,
        pdf_path: relativePath
      }, (err, result) => {
        if (err) reject(err);
        else resolve(result);
      });
    });

    res.json({
      success: true,
      downloadUrl: relativePath,
      message: 'Raport generat cu succes'
    });

  } catch (error) {
    console.error('Eroare la generarea raportului:', error);
    res.status(500).json({ error: 'Eroare la generarea raportului' });
  }
});

// Descarcă raport PDF
router.get('/download/:id', (req, res) => {
  const reportId = req.params.id;
  
  Report.getById(reportId, (err, report) => {
    if (err || !report) {
      return res.status(404).json({ error: 'Raportul nu a fost găsit' });
    }
    
    const fullPath = path.join(__dirname, '..', 'public', report.pdf_path);
    
    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({ error: 'Fișierul PDF nu există' });
    }
    
    res.download(fullPath);
  });
});

// Șterge raport
router.delete('/:id', (req, res) => {
  const reportId = req.params.id;
  
  Report.getById(reportId, (err, report) => {
    if (err || !report) {
      return res.status(404).json({ error: 'Raportul nu a fost găsit' });
    }
    
    // Șterge fișierul PDF
    const fullPath = path.join(__dirname, '..', 'public', report.pdf_path);
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
    }
    
    // Șterge din baza de date
    Report.delete(reportId, (err) => {
      if (err) {
        return res.status(500).json({ error: 'Eroare la ștergerea raportului' });
      }
      res.json({ success: true, message: 'Raport șters cu succes' });
    });
  });
});

// Funcție pentru generarea PDF
function generatePDF(filePath, data) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50 });
    const stream = fs.createWriteStream(filePath);
    
    doc.pipe(stream);
    
    // Titlu
    doc.fontSize(24).text('Raport Instagram Analytics', { align: 'center' });
    doc.moveDown();
    
    // Informații cont
    doc.fontSize(16).text(`Cont: @${data.account.username}`, { align: 'left' });
    doc.fontSize(12).text(`Perioadă: ${moment(data.startDate).format('DD MMM YYYY')} - ${moment(data.endDate).format('DD MMM YYYY')}`);
    doc.text(`Tip raport: ${data.periodType === 'weekly' ? 'Săptămânal' : 'Lunar'}`);
    doc.moveDown(2);
    
    // Metrici principale
    doc.fontSize(18).text('Metrici Principale', { underline: true });
    doc.moveDown();
    
    doc.fontSize(12);
    doc.text(`Reach Total: ${data.metrics.total_reach || 0}`);
    doc.text(`Impressions Totale: ${data.metrics.total_impressions || 0}`);
    doc.text(`Engagement Total: ${data.metrics.total_engagement || 0}`);
    doc.text(`Likes: ${data.metrics.total_likes || 0}`);
    doc.text(`Comments: ${data.metrics.total_comments || 0}`);
    doc.text(`Schimbare Followers: ${data.metrics.net_follower_change || 0}`);
    doc.moveDown(2);
    
    // Tabel cu date zilnice
    doc.fontSize(18).text('Date Zilnice', { underline: true });
    doc.moveDown();
    
    // Antet tabel
    const tableTop = doc.y;
    const tableLeft = 50;
    const colWidths = [80, 80, 100, 100, 100];
    
    doc.fontSize(10).font('Helvetica-Bold');
    doc.text('Data', tableLeft, tableTop, { width: colWidths[0], align: 'left' });
    doc.text('Reach', tableLeft + colWidths[0], tableTop, { width: colWidths[1], align: 'right' });
    doc.text('Impressions', tableLeft + colWidths[0] + colWidths[1], tableTop, { width: colWidths[2], align: 'right' });
    doc.text('Engagement', tableLeft + colWidths[0] + colWidths[1] + colWidths[2], tableTop, { width: colWidths[3], align: 'right' });
    doc.text('Followers', tableLeft + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3], tableTop, { width: colWidths[4], align: 'right' });
    
    doc.moveTo(tableLeft, tableTop + 15).lineTo(tableLeft + colWidths.reduce((a, b) => a + b, 0), tableTop + 15).stroke();
    
    // Rânduri tabel
    doc.font('Helvetica');
    let y = tableTop + 30;
    
    data.insights.forEach((insight, index) => {
      if (y > 750) {
        doc.addPage();
        y = 50;
      }
      
      doc.fontSize(9);
      doc.text(moment(insight.date).format('DD MMM'), tableLeft, y, { width: colWidths[0], align: 'left' });
      doc.text(insight.reach.toString(), tableLeft + colWidths[0], y, { width: colWidths[1], align: 'right' });
      doc.text(insight.impressions.toString(), tableLeft + colWidths[0] + colWidths[1], y, { width: colWidths[2], align: 'right' });
      doc.text(insight.engagement.toString(), tableLeft + colWidths[0] + colWidths[1] + colWidths[2], y, { width: colWidths[3], align: 'right' });
      doc.text(insight.follower_change.toString(), tableLeft + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3], y, { width: colWidths[4], align: 'right' });
      
      y += 20;
    });
    
    // Recomandări
    doc.moveDown(2);
    doc.fontSize(18).text('Recomandări', { underline: true });
    doc.moveDown();
    
    doc.fontSize(12);
    const engagementRate = data.metrics.total_engagement / data.metrics.total_reach * 100;
    
    if (engagementRate < 3) {
      doc.text('• Rata de engagement este sub medie. Încearcă să creezi conținut mai interactiv.');
      doc.moveDown();
    }
    
    if (data.metrics.net_follower_change < 0) {
      doc.text('• Ai pierdut followers. Analizează conținutul recent și ajustează strategia.');
      doc.moveDown();
    }
    
    doc.text('• Postează consistent la orele când audiența ta este cea mai activă.');
    doc.moveDown();
    doc.text('• Folosește hashtag-uri relevante pentru a crește reach-ul organic.');
    doc.moveDown();
    doc.text('• Interacționează cu comunitatea prin răspunsuri la comentarii și mesaje.');
    
    // Footer
    doc.fontSize(10).fillColor('#666');
    doc.text(`Generat la ${moment().format('DD MMM YYYY, HH:mm')}`, 50, 750, { align: 'center', width: 500 });
    
    doc.end();
    
    stream.on('finish', resolve);
    stream.on('error', reject);
  });
}

module.exports = router;
