const { Client } = require('@notionhq/client');
const { db } = require('../config/database');

class NotionService {
  constructor() {
    this.client = null;
  }

  initializeClient(apiKey) {
    this.client = new Client({ auth: apiKey });
  }

  async getAuthUrl() {
    // Notion uses a different OAuth flow - users need to grant access via their integration
    // Return the URL for the integration authorization page
    return 'https://www.notion.so/my-integrations';
  }

  async saveToken(userId, accessToken, workspaceId) {
    const stmt = db.prepare(`
      INSERT INTO notion_tokens (user_id, access_token, workspace_id, updated_at)
      VALUES (?, ?, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(user_id) DO UPDATE SET
        access_token = excluded.access_token,
        workspace_id = excluded.workspace_id,
        updated_at = CURRENT_TIMESTAMP
    `);

    stmt.run(userId, accessToken, workspaceId);
    
    this.initializeClient(accessToken);
    return { success: true };
  }

  getToken(userId) {
    const stmt = db.prepare('SELECT * FROM notion_tokens WHERE user_id = ?');
    const tokenData = stmt.get(userId);

    if (tokenData && tokenData.access_token) {
      this.initializeClient(tokenData.access_token);
      return tokenData.access_token;
    }

    return null;
  }

  async createPage(userId, pageDetails) {
    try {
      const token = this.getToken(userId);
      if (!token) {
        throw new Error('Notion not connected');
      }

      const databaseId = process.env.NOTION_DATABASE_ID;
      
      if (!databaseId) {
        throw new Error('NOTION_DATABASE_ID not configured');
      }

      const response = await this.client.pages.create({
        parent: { database_id: databaseId },
        properties: {
          Name: {
            title: [
              {
                text: {
                  content: pageDetails.title || 'Social Media Post'
                }
              }
            ]
          },
          Status: {
            select: {
              name: pageDetails.status || 'Scheduled'
            }
          }
        },
        children: [
          {
            paragraph: {
              rich_text: [
                {
                  text: {
                    content: pageDetails.content || ''
                  }
                }
              ]
            }
          }
        ]
      });

      return {
        success: true,
        pageId: response.id,
        url: response.url
      };
    } catch (error) {
      console.error('Error creating Notion page:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  async getDatabaseItems(userId) {
    try {
      const token = this.getToken(userId);
      if (!token) {
        return { items: [] };
      }

      const databaseId = process.env.NOTION_DATABASE_ID;
      
      if (!databaseId) {
        throw new Error('NOTION_DATABASE_ID not configured');
      }

      const response = await this.client.databases.query({
        database_id: databaseId,
        sorts: [
          {
            property: 'Created time',
            direction: 'descending'
          }
        ]
      });

      return {
        success: true,
        items: response.results
      };
    } catch (error) {
      console.error('Error getting Notion database items:', error);
      return {
        success: false,
        error: error.message,
        items: []
      };
    }
  }

  async updatePage(userId, pageId, updates) {
    try {
      const token = this.getToken(userId);
      if (!token) {
        throw new Error('Notion not connected');
      }

      const response = await this.client.pages.update({
        page_id: pageId,
        properties: updates
      });

      return {
        success: true,
        pageId: response.id,
        url: response.url
      };
    } catch (error) {
      console.error('Error updating Notion page:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  async disconnect(userId) {
    const stmt = db.prepare('DELETE FROM notion_tokens WHERE user_id = ?');
    stmt.run(userId);
    this.client = null;
    return { success: true };
  }

  isConnected(userId) {
    return this.getToken(userId) !== null;
  }
}

module.exports = new NotionService();
