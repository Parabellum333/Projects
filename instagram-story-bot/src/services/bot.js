class BotService {
  constructor(instagramService, databaseService) {
    this.instagramService = instagramService;
    this.databaseService = databaseService;
    this.pollingInterval = null;
  }

  // Personalize message with username
  personalizeMessage(template, username) {
    return template.replace('{username}', username);
  }

  // Process and respond to a mention
  async processMention(mentionData) {
    try {
      const autoResponseEnabled = this.databaseService.getSetting('auto_response_enabled');
      
      if (autoResponseEnabled !== 'true') {
        console.log('Auto-response is disabled');
        return { success: false, reason: 'Auto-response disabled' };
      }

      const username = mentionData.from?.username || 'friend';
      const userId = mentionData.from?.id;
      const responseTemplate = this.databaseService.getSetting('response_message');
      const personalizedMessage = this.personalizeMessage(responseTemplate, username);

      // Send response
      const sendResult = await this.instagramService.sendMessage(userId, personalizedMessage);

      // Update database
      this.databaseService.saveInteraction({
        instagramUserId: userId,
        username: username,
        interactionType: 'mention',
        storyId: mentionData.media_id,
        responseSent: 1,
        responseMessage: personalizedMessage
      });

      const today = new Date().toISOString().split('T')[0];
      this.databaseService.incrementResponsesSent(today);

      console.log(`Response sent to ${username}: ${personalizedMessage}`);
      
      return {
        success: true,
        username,
        message: personalizedMessage,
        instagramResponse: sendResult
      };
    } catch (error) {
      console.error('Error processing mention:', error.message);
      return { success: false, error: error.message };
    }
  }

  // Process and respond to a story reply
  async processStoryReply(replyData) {
    try {
      const autoResponseEnabled = this.databaseService.getSetting('auto_response_enabled');
      
      if (autoResponseEnabled !== 'true') {
        console.log('Auto-response is disabled');
        return { success: false, reason: 'Auto-response disabled' };
      }

      const username = replyData.from?.username || 'friend';
      const userId = replyData.from?.id;
      const responseTemplate = this.databaseService.getSetting('response_message');
      const personalizedMessage = this.personalizeMessage(responseTemplate, username);

      // Send response
      const sendResult = await this.instagramService.sendMessage(userId, personalizedMessage);

      // Update database
      this.databaseService.saveInteraction({
        instagramUserId: userId,
        username: username,
        interactionType: 'reply',
        storyId: replyData.story?.id,
        message: replyData.text,
        responseSent: 1,
        responseMessage: personalizedMessage
      });

      const today = new Date().toISOString().split('T')[0];
      this.databaseService.incrementResponsesSent(today);

      console.log(`Response sent to ${username} for story reply: ${personalizedMessage}`);
      
      return {
        success: true,
        username,
        message: personalizedMessage,
        instagramResponse: sendResult
      };
    } catch (error) {
      console.error('Error processing story reply:', error.message);
      return { success: false, error: error.message };
    }
  }

  // Start polling for new mentions and replies
  startPolling(intervalMs = 60000) {
    console.log(`Starting bot polling every ${intervalMs / 1000} seconds...`);
    
    this.pollingInterval = setInterval(async () => {
      try {
        // Fetch new mentions
        const mentions = await this.instagramService.getStoryMentions();
        
        // Fetch new replies
        const replies = await this.instagramService.getStoryReplies();

        console.log(`Found ${mentions.length} new mentions and ${replies.length} new replies`);

        // Process each mention
        for (const mention of mentions) {
          await this.processMention(mention);
        }

        // Process each reply
        for (const reply of replies) {
          await this.processStoryReply(reply);
        }
      } catch (error) {
        console.error('Error during polling:', error.message);
      }
    }, intervalMs);
  }

  // Stop polling
  stopPolling() {
    if (this.pollingInterval) {
      clearInterval(this.pollingInterval);
      this.pollingInterval = null;
      console.log('Bot polling stopped');
    }
  }

  // Manual trigger for testing
  async triggerCheck() {
    try {
      const mentions = await this.instagramService.getStoryMentions();
      const replies = await this.instagramService.getStoryReplies();

      const results = {
        mentions: [],
        replies: []
      };

      for (const mention of mentions) {
        const result = await this.processMention(mention);
        results.mentions.push(result);
      }

      for (const reply of replies) {
        const result = await this.processStoryReply(reply);
        results.replies.push(result);
      }

      return results;
    } catch (error) {
      console.error('Error during manual check:', error.message);
      throw error;
    }
  }
}

module.exports = BotService;
