const PDFDocument = require('pdfkit');
const path = require('path');

class PDFGenerator {
    static async generateDashboardReport(userData, stats, topVideos, demographics) {
        return new Promise((resolve, reject) => {
            const doc = new PDFDocument({ margin: 50 });
            const buffers = [];
            
            doc.on('data', buffers.push.bind(buffers));
            doc.on('end', () => resolve(Buffer.concat(buffers)));

            // Header
            doc.fontSize(24).font('Helvetica-Bold').text('TikTok Analytics Report', { align: 'center' });
            doc.moveDown();
            doc.fontSize(12).font('Helvetica').text(`Generated: ${new Date().toLocaleDateString()}`, { align: 'center' });
            doc.moveDown();

            // User Profile Section
            doc.fontSize(18).font('Helvetica-Bold').text('Profile Overview');
            doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
            doc.moveDown(0.5);
            
            if (userData.avatar_url) {
                try {
                    doc.image(userData.avatar_url, 50, doc.y, { width: 80, height: 80 });
                } catch (e) {
                    doc.rect(50, doc.y, 80, 80).stroke();
                    doc.fontSize(10).text('Avatar', 65, doc.y + 35, { align: 'center' });
                }
            } else {
                doc.rect(50, doc.y, 80, 80).stroke();
                doc.fontSize(10).text('No Avatar', 60, doc.y + 35, { align: 'center' });
            }
            
            doc.fontSize(14).font('Helvetica-Bold').text(userData.display_name || userData.username || 'Unknown', 150, doc.y);
            doc.fontSize(12).font('Helvetica').text(`@${userData.username || 'unknown'}`, 150, doc.y + 20);
            doc.moveDown(3);

            // Statistics Section
            doc.fontSize(18).font('Helvetica-Bold').text('Current Statistics');
            doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
            doc.moveDown(0.5);
            
            if (stats && stats.follower_count !== undefined) {
                doc.fontSize(12).font('Helvetica-Bold').text(`Followers: ${stats.follower_count.toLocaleString()}`);
                doc.text(`Following: ${stats.following_count?.toLocaleString() || 'N/A'}`);
                doc.text(`Total Likes: ${stats.likes_count?.toLocaleString() || 'N/A'}`);
                doc.text(`Videos: ${stats.video_count?.toLocaleString() || 'N/A'}`);
            } else {
                doc.fontSize(12).font('Helvetica-Oblique').text('Statistics not available');
            }
            doc.moveDown(2);

            // Top Videos Section
            doc.fontSize(18).font('Helvetica-Bold').text('Top Performing Videos');
            doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
            doc.moveDown(0.5);
            
            if (topVideos && topVideos.length > 0) {
                topVideos.slice(0, 5).forEach((video, index) => {
                    doc.fontSize(12).font('Helvetica-Bold').text(`${index + 1}. ${video.description || 'Untitled'}`, { width: 400 });
                    doc.font('Helvetica').fontSize(10);
                    doc.text(`Views: ${video.view_count?.toLocaleString() || video.statistics?.play_count?.toLocaleString() || 'N/A'}`);
                    doc.text(`Likes: ${video.like_count?.toLocaleString() || video.statistics?.like_count?.toLocaleString() || 'N/A'}`);
                    doc.text(`Comments: ${video.comment_count?.toLocaleString() || video.statistics?.comment_count?.toLocaleString() || 'N/A'}`);
                    doc.moveDown(0.5);
                });
            } else {
                doc.fontSize(12).font('Helvetica-Oblique').text('No video data available');
            }
            doc.moveDown(1);

            // Demographics Section
            doc.fontSize(18).font('Helvetica-Bold').text('Audience Demographics');
            doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
            doc.moveDown(0.5);
            
            if (demographics && demographics.age) {
                doc.fontSize(14).font('Helvetica-Bold').text('Age Distribution:');
                doc.font('Helvetica').fontSize(11);
                demographics.age.forEach(age => {
                    doc.text(`${age.ageGroup}: ${age.percentage}%`);
                });
                doc.moveDown(1);
                
                doc.fontSize(14).font('Helvetica-Bold').text('Gender Distribution:');
                doc.font('Helvetica').fontSize(11);
                if (demographics.gender) {
                    demographics.gender.forEach(gender => {
                        doc.text(`${gender.gender.charAt(0).toUpperCase() + gender.gender.slice(1)}: ${gender.percentage}%`);
                    });
                }
                doc.moveDown(1);
                
                doc.fontSize(14).font('Helvetica-Bold').text('Top Countries:');
                doc.font('Helvetica').fontSize(11);
                if (demographics.countries) {
                    demographics.countries.slice(0, 5).forEach(country => {
                        doc.text(`${country.country}: ${country.percentage}%`);
                    });
                }
            } else {
                doc.fontSize(12).font('Helvetica-Oblique').text('Demographic data not available');
            }
            doc.moveDown(2);

            // Recommendations Section
            doc.fontSize(18).font('Helvetica-Bold').text('Growth Recommendations');
            doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
            doc.moveDown(0.5);
            
            const recommendations = [
                'Post consistently during peak engagement hours (6-9 PM)',
                'Use trending sounds and hashtags in your niche',
                'Engage with your audience through comments and duets',
                'Create content that encourages shares and saves',
                'Collaborate with other creators in your field',
                'Analyze your top-performing videos and replicate successful elements'
            ];
            
            recommendations.forEach(rec => {
                doc.fontSize(11).font('Helvetica').text(`• ${rec}`, { indent: 20 });
            });
            doc.moveDown(2);

            // Footer
            doc.fontSize(10).font('Helvetica-Oblique').text('This report was generated by TikTok Analytics', { align: 'center' });
            doc.text('For more insights, visit your dashboard', { align: 'center' });

            doc.end();
        });
    }

    static async generateComparisonReport(userStats, competitorStats) {
        return new Promise((resolve, reject) => {
            const doc = new PDFDocument({ margin: 50 });
            const buffers = [];
            
            doc.on('data', buffers.push.bind(buffers));
            doc.on('end', () => resolve(Buffer.concat(buffers)));

            // Header
            doc.fontSize(24).font('Helvetica-Bold').text('Competitor Comparison Report', { align: 'center' });
            doc.moveDown();
            doc.fontSize(12).font('Helvetica').text(`Generated: ${new Date().toLocaleDateString()}`, { align: 'center' });
            doc.moveDown(2);

            // Comparison Table
            doc.fontSize(16).font('Helvetica-Bold').text('Metrics Comparison');
            doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
            doc.moveDown(0.5);
            
            const metrics = ['Followers', 'Following', 'Total Likes', 'Videos'];
            const userValues = [
                userStats?.follower_count || 0,
                userStats?.following_count || 0,
                userStats?.likes_count || 0,
                userStats?.video_count || 0
            ];
            
            // Simple text-based comparison
            doc.fontSize(12).font('Helvetica-Bold').text('Your Account:', 50, doc.y);
            doc.moveDown(0.5);
            metrics.forEach((metric, i) => {
                doc.font('Helvetica').text(`${metric}: ${userValues[i].toLocaleString()}`);
            });
            doc.moveDown(2);
            
            if (competitorStats && competitorStats.length > 0) {
                competitorStats.forEach((comp, index) => {
                    doc.fontSize(14).font('Helvetica-Bold').text(`Competitor ${index + 1}: @${comp.username || 'unknown'}`);
                    doc.font('Helvetica').fontSize(12);
                    doc.text(`Followers: ${comp.stats?.follower_count?.toLocaleString() || 'N/A'}`);
                    doc.text(`Following: ${comp.stats?.following_count?.toLocaleString() || 'N/A'}`);
                    doc.text(`Total Likes: ${comp.stats?.likes_count?.toLocaleString() || 'N/A'}`);
                    doc.text(`Videos: ${comp.stats?.video_count?.toLocaleString() || 'N/A'}`);
                    doc.moveDown(1);
                });
            } else {
                doc.fontSize(12).font('Helvetica-Oblique').text('No competitor data available. Add competitors to track.');
            }
            doc.moveDown(2);

            // Insights
            doc.fontSize(16).font('Helvetica-Bold').text('Key Insights');
            doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
            doc.moveDown(0.5);
            
            doc.fontSize(11).font('Helvetica').text('• Compare your engagement rates with competitors');
            doc.text('• Identify content gaps and opportunities');
            doc.text('• Learn from competitors\' successful strategies');
            doc.text('• Track your progress relative to industry benchmarks');

            doc.end();
        });
    }
}

module.exports = PDFGenerator;
