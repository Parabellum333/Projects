// Background service worker pentru extensie
const API_BASE_URL = 'http://localhost:3000';

// Ascultă mesajele de la popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'scanExtensions') {
    scanChromeWebStore()
      .then(results => {
        saveToBackend(results);
        sendResponse({ success: true, data: results });
      })
      .catch(error => {
        sendResponse({ success: false, error: error.message });
      });
    return true; // Menține canalul deschis pentru răspuns asincron
  }
  
  if (request.action === 'getDashboardData') {
    fetchDashboardData()
      .then(data => sendResponse({ success: true, data }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }
  
  if (request.action === 'exportCSV') {
    exportToCSV(request.data)
      .then(() => sendResponse({ success: true }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }
});

// Scanează Chrome Web Store pentru extensii
async function scanChromeWebStore() {
  const categories = [
    'ext/7-web-development-extensions',
    'ext/11-web-apps',
    'ext/12-productivity',
    'ext/13-social-communication',
    'ext/14-photos',
    'ext/15-fun',
    'ext/16-bookmarks',
    'ext/17-blogging',
    'ext/18-shopping',
    'ext/19-sports-games',
    'ext/20-news-weather',
    'ext/21-entertainment',
    'ext/22-accessibility',
    'ext/23-education',
    'ext/24-financial-services'
  ];
  
  const allExtensions = [];
  
  for (const category of categories) {
    try {
      const response = await fetch(`https://chromewebstore.google.com/category/${category}`);
      // Notă: Aceasta este o implementare simplificată
      // În practică, ar trebui să folosim Puppeteer pentru scraping real
      console.log(`Scanning category: ${category}`);
    } catch (error) {
      console.error(`Error scanning category ${category}:`, error);
    }
  }
  
  // Simulare date pentru demonstrație (înlocuiește cu scraping real)
  const mockExtensions = await generateMockExtensions();
  return mockExtensions;
}

// Generează extensii mock pentru demonstrație
async function generateMockExtensions() {
  const extensions = [
    {
      id: 'extension_1',
      name: 'SEO Analyzer Pro',
      users: 15000,
      lastUpdated: '2022-01-15',
      category: 'Web Development',
      rating: 4.5,
      estimatedRevenue: 750
    },
    {
      id: 'extension_2',
      name: 'Social Media Scheduler',
      users: 25000,
      lastUpdated: '2021-11-20',
      category: 'Productivity',
      rating: 4.2,
      estimatedRevenue: 1250
    },
    {
      id: 'extension_3',
      name: 'Password Generator Plus',
      users: 8500,
      lastUpdated: '2022-03-10',
      category: 'Security',
      rating: 4.7,
      estimatedRevenue: 425
    },
    {
      id: 'extension_4',
      name: 'Color Picker Ultimate',
      users: 45000,
      lastUpdated: '2021-08-05',
      category: 'Web Development',
      rating: 4.3,
      estimatedRevenue: 2250
    },
    {
      id: 'extension_5',
      name: 'Tab Manager Pro',
      users: 12000,
      lastUpdated: '2022-02-28',
      category: 'Productivity',
      rating: 4.6,
      estimatedRevenue: 600
    }
  ];
  
  return extensions;
}

// Salvează datele în backend
async function saveToBackend(extensions) {
  try {
    const response = await fetch(`${API_BASE_URL}/api/extensions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ extensions })
    });
    
    if (!response.ok) {
      throw new Error('Failed to save to backend');
    }
    
    return await response.json();
  } catch (error) {
    console.error('Error saving to backend:', error);
    throw error;
  }
}

// Obține date pentru dashboard
async function fetchDashboardData() {
  try {
    const response = await fetch(`${API_BASE_URL}/api/dashboard`);
    
    if (!response.ok) {
      throw new Error('Failed to fetch dashboard data');
    }
    
    return await response.json();
  } catch (error) {
    console.error('Error fetching dashboard data:', error);
    throw error;
  }
}

// Exportă în CSV
async function exportToCSV(data) {
  const csvContent = convertToCSV(data);
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  
  chrome.downloads.download({
    url: url,
    filename: 'niche_extensions.csv',
    saveAs: true
  });
}

// Convertește datele în format CSV
function convertToCSV(data) {
  const headers = ['ID', 'Name', 'Users', 'Last Updated', 'Category', 'Rating', 'Estimated Revenue ($)'];
  const rows = data.map(ext => [
    ext.id,
    ext.name,
    ext.users,
    ext.lastUpdated,
    ext.category,
    ext.rating,
    ext.estimatedRevenue
  ].join(','));
  
  return [headers.join(','), ...rows].join('\n');
}
