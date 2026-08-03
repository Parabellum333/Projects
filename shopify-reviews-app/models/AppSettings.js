const db = require('./database');

class AppSettings {
  static findByShopId(shopId) {
    const stmt = db.prepare('SELECT * FROM app_settings WHERE shop_id = ?');
    return stmt.get(shopId);
  }

  static createOrUpdate(shopId, settings) {
    const existing = this.findByShopId(shopId);
    
    if (existing) {
      const stmt = db.prepare(`
        UPDATE app_settings 
        SET widget_color_primary = COALESCE(?, widget_color_primary),
            widget_color_secondary = COALESCE(?, widget_color_secondary),
            widget_position = COALESCE(?, widget_position),
            show_photos = COALESCE(?, show_photos),
            show_videos = COALESCE(?, show_videos),
            require_approval = COALESCE(?, require_approval),
            auto_approve_verified = COALESCE(?, auto_approve_verified),
            enable_loyalty_points = COALESCE(?, enable_loyalty_points),
            loyalty_points_review = COALESCE(?, loyalty_points_review),
            loyalty_points_photo = COALESCE(?, loyalty_points_photo),
            loyalty_points_video = COALESCE(?, loyalty_points_video),
            email_subject = COALESCE(?, email_subject),
            email_delay_days = COALESCE(?, email_delay_days),
            updated_at = CURRENT_TIMESTAMP
        WHERE shop_id = ?
      `);
      
      stmt.run(
        settings.widget_color_primary,
        settings.widget_color_secondary,
        settings.widget_position,
        settings.show_photos,
        settings.show_videos,
        settings.require_approval,
        settings.auto_approve_verified,
        settings.enable_loyalty_points,
        settings.loyalty_points_review,
        settings.loyalty_points_photo,
        settings.loyalty_points_video,
        settings.email_subject,
        settings.email_delay_days,
        shopId
      );
      
      return this.findByShopId(shopId);
    } else {
      const stmt = db.prepare(`
        INSERT INTO app_settings (
          shop_id, widget_color_primary, widget_color_secondary, widget_position,
          show_photos, show_videos, require_approval, auto_approve_verified,
          enable_loyalty_points, loyalty_points_review, loyalty_points_photo, loyalty_points_video,
          email_subject, email_delay_days
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      
      stmt.run(
        shopId,
        settings.widget_color_primary || '#3b82f6',
        settings.widget_color_secondary || '#1e40af',
        settings.widget_position || 'below_description',
        settings.show_photos !== undefined ? settings.show_photos : 1,
        settings.show_videos !== undefined ? settings.show_videos : 1,
        settings.require_approval !== undefined ? settings.require_approval : 1,
        settings.auto_approve_verified || 0,
        settings.enable_loyalty_points || 0,
        settings.loyalty_points_review || 10,
        settings.loyalty_points_photo || 20,
        settings.loyalty_points_video || 30,
        settings.email_subject || 'We would love your review!',
        settings.email_delay_days || 7
      );
      
      return this.findByShopId(shopId);
    }
  }

  static getDefaults() {
    return {
      widget_color_primary: '#3b82f6',
      widget_color_secondary: '#1e40af',
      widget_position: 'below_description',
      show_photos: 1,
      show_videos: 1,
      require_approval: 1,
      auto_approve_verified: 0,
      enable_loyalty_points: 0,
      loyalty_points_review: 10,
      loyalty_points_photo: 20,
      loyalty_points_video: 30,
      email_subject: 'We would love your review!',
      email_delay_days: 7
    };
  }
}

module.exports = AppSettings;
