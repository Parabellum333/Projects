const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');
const db = require('../config/database');

class ReportService {
  async generateMonthlyReport(year, month) {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument();
      const filePath = path.join(__dirname, `../reports/monthly_report_${year}_${month}.pdf`);
      
      // Ensure reports directory exists
      const reportsDir = path.dirname(filePath);
      if (!fs.existsSync(reportsDir)) {
        fs.mkdirSync(reportsDir, { recursive: true });
      }

      const stream = fs.createWriteStream(filePath);
      doc.pipe(stream);

      // Title
      doc.fontSize(20).text(`Raport Lunar - ${month}/${year}`, { align: 'center' });
      doc.moveDown();

      // Get total members
      db.get('SELECT COUNT(*) as count FROM members WHERE is_active = 1', [], (err, memberRow) => {
        if (err) {
          reject(err);
          return;
        }

        doc.fontSize(16).text('Statistici Generale', { underline: true });
        doc.moveDown();
        doc.fontSize(12).text(`Total Membri Activi: ${memberRow.count}`);
        doc.moveDown();

        // Get new members this month
        const startDate = `${year}-${month.toString().padStart(2, '0')}-01`;
        const endDate = `${year}-${month.toString().padStart(2, '0')}-31`;

        db.get(
          'SELECT COUNT(*) as count FROM members WHERE joined_at BETWEEN ? AND ?',
          [startDate, endDate],
          (err, newMemberRow) => {
            if (err) {
              reject(err);
              return;
            }

            doc.text(`Membri Noi în Luna Aceasta: ${newMemberRow.count}`);
            doc.moveDown();

            // Get messages sent
            db.get(
              'SELECT COUNT(*) as count FROM message_logs WHERE sent_at BETWEEN ? AND ?',
              [startDate, endDate],
              (err, messageRow) => {
                if (err) {
                  reject(err);
                  return;
                }

                doc.text(`Mesaje Trimise: ${messageRow.count}`);
                doc.moveDown(2);

                // Top members by duration
                doc.fontSize(16).text('Top Membri (după durată)', { underline: true });
                doc.moveDown();

                db.all(
                  'SELECT name, duration_months FROM members WHERE is_active = 1 ORDER BY duration_months DESC LIMIT 10',
                  [],
                  (err, rows) => {
                    if (err) {
                      reject(err);
                      return;
                    }

                    rows.forEach((row, index) => {
                      doc.fontSize(12).text(`${index + 1}. ${row.name} - ${row.duration_months} luni`);
                    });

                    doc.moveDown(2);

                    // Growth analysis
                    doc.fontSize(16).text('Analiza Creșterii', { underline: true });
                    doc.moveDown();

                    // Previous month comparison
                    const prevMonth = month === 1 ? 12 : month - 1;
                    const prevYear = month === 1 ? year - 1 : year;
                    const prevStartDate = `${prevYear}-${prevMonth.toString().padStart(2, '0')}-01`;
                    const prevEndDate = `${prevYear}-${prevMonth.toString().padStart(2, '0')}-31`;

                    db.get(
                      'SELECT COUNT(*) as count FROM members WHERE joined_at BETWEEN ? AND ?',
                      [prevStartDate, prevEndDate],
                      (err, prevMonthRow) => {
                        if (err) {
                          reject(err);
                          return;
                        }

                        const growth = newMemberRow.count - (prevMonthRow?.count || 0);
                        const growthPercent = prevMonthRow?.count > 0 
                          ? ((growth / prevMonthRow.count) * 100).toFixed(2) 
                          : 0;

                        doc.fontSize(12).text(`Creștere față de luna anterioară: ${growth > 0 ? '+' : ''}${growth} membri (${growthPercent}%)`);
                        doc.moveDown();

                        // Footer
                        doc.fontSize(10).text(`Generat la: ${new Date().toLocaleString('ro-RO')}`, { align: 'right' });

                        doc.end();
                        resolve({ success: true, filePath });
                      }
                    );
                  }
                );
              }
            );
          }
        );
      });
    });
  }
}

module.exports = new ReportService();
