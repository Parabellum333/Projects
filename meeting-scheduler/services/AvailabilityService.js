const GoogleCalendarService = require('./GoogleCalendarService');
const OutlookCalendarService = require('./OutlookCalendarService');

class AvailabilityService {
  /**
   * Find optimal meeting times based on participant availability
   * @param {Array} participants - Array of participant objects with calendarProvider and tokens
   * @param {Date} startDate - Start of search period
   * @param {Date} endDate - End of search period
   * @param {number} durationMinutes - Required meeting duration in minutes
   * @returns {Array} Array of available time slots
   */
  static async findOptimalTimes(participants, startDate, endDate, durationMinutes = 30) {
    try {
      // Collect all busy slots from all participants
      const allBusySlots = [];

      for (const participant of participants) {
        const busySlots = await this.getParticipantBusySlots(
          participant.calendarProvider,
          participant.tokens,
          startDate,
          endDate
        );
        allBusySlots.push(...busySlots);
      }

      // Merge overlapping busy slots
      const mergedBusySlots = this.mergeOverlappingSlots(allBusySlots);

      // Find available slots
      const availableSlots = this.findAvailableSlots(
        mergedBusySlots,
        startDate,
        endDate,
        durationMinutes
      );

      return availableSlots;
    } catch (error) {
      console.error('Error finding optimal times:', error);
      throw error;
    }
  }

  static async getParticipantBusySlots(calendarProvider, tokens, startDate, endDate) {
    try {
      if (calendarProvider === 'google') {
        const service = new GoogleCalendarService(tokens.accessToken, tokens.refreshToken);
        const availability = await service.getAvailability(startDate, endDate);
        return availability.busySlots || [];
      } else if (calendarProvider === 'microsoft') {
        const service = new OutlookCalendarService(tokens.accessToken);
        const availability = await service.getAvailability(startDate, endDate);
        return availability.busySlots || [];
      }
      return [];
    } catch (error) {
      console.error(`Error getting busy slots for ${calendarProvider}:`, error);
      return [];
    }
  }

  static mergeOverlappingSlots(slots) {
    if (slots.length === 0) return [];

    // Sort by start time
    const sorted = slots.sort((a, b) => a.start.getTime() - b.start.getTime());

    const merged = [sorted[0]];

    for (let i = 1; i < sorted.length; i++) {
      const current = sorted[i];
      const lastMerged = merged[merged.length - 1];

      // If current slot overlaps with last merged slot
      if (current.start.getTime() <= lastMerged.end.getTime()) {
        // Extend the end time if needed
        lastMerged.end = new Date(Math.max(lastMerged.end.getTime(), current.end.getTime()));
      } else {
        merged.push(current);
      }
    }

    return merged;
  }

  static findAvailableSlots(busySlots, startDate, endDate, durationMinutes) {
    const availableSlots = [];
    const durationMs = durationMinutes * 60 * 1000;
    
    let currentTime = new Date(startDate.getTime());

    for (const busySlot of busySlots) {
      // Check if there's enough time before this busy slot
      if (busySlot.start.getTime() - currentTime.getTime() >= durationMs) {
        availableSlots.push({
          start: new Date(currentTime.getTime()),
          end: new Date(currentTime.getTime() + durationMs)
        });
      }

      // Move current time to end of busy slot
      currentTime = new Date(Math.max(currentTime.getTime(), busySlot.end.getTime()));
    }

    // Check remaining time after last busy slot
    if (endDate.getTime() - currentTime.getTime() >= durationMs) {
      availableSlots.push({
        start: new Date(currentTime.getTime()),
        end: new Date(currentTime.getTime() + durationMs)
      });
    }

    return availableSlots;
  }

  /**
   * Score time slots based on various factors
   * @param {Array} slots - Available time slots
   * @param {Object} preferences - User preferences (working hours, preferred times, etc.)
   * @returns {Array} Slots with scores
   */
  static scoreTimeSlots(slots, preferences = {}) {
    const defaultPreferences = {
      workingHoursStart: 9, // 9 AM
      workingHoursEnd: 17,  // 5 PM
      avoidEarlyMorning: true,
      avoidLateAfternoon: true,
      preferMidday: true
    };

    const prefs = { ...defaultPreferences, ...preferences };

    return slots.map(slot => {
      let score = 100;
      const hour = slot.start.getHours();

      // Penalize early morning slots
      if (prefs.avoidEarlyMorning && hour < 10) {
        score -= 20;
      }

      // Penalize late afternoon slots
      if (prefs.avoidLateAfternoon && hour >= 16) {
        score -= 20;
      }

      // Bonus for midday slots
      if (prefs.preferMidday && hour >= 10 && hour <= 14) {
        score += 15;
      }

      // Check if within working hours
      if (hour < prefs.workingHoursStart || hour >= prefs.workingHoursEnd) {
        score -= 30;
      }

      // Prefer Monday-Thursday over Friday
      const dayOfWeek = slot.start.getDay();
      if (dayOfWeek === 5) { // Friday
        score -= 10;
      }

      return {
        ...slot,
        score,
        startTimeFormatted: slot.start.toLocaleString(),
        endTimeFormatted: slot.end.toLocaleString()
      };
    }).sort((a, b) => b.score - a.score);
  }

  /**
   * Get best available times for a meeting
   * @param {Array} participants - Participant information
   * @param {Date} startDate - Search start date
   * @param {Date} endDate - Search end date
   * @param {number} durationMinutes - Meeting duration
   * @param {number} limit - Maximum number of slots to return
   * @returns {Array} Top recommended time slots
   */
  static async getBestMeetingTimes(participants, startDate, endDate, durationMinutes = 30, limit = 5) {
    const availableSlots = await this.findOptimalTimes(
      participants,
      startDate,
      endDate,
      durationMinutes
    );

    const scoredSlots = this.scoreTimeSlots(availableSlots);

    return scoredSlots.slice(0, limit);
  }
}

module.exports = AvailabilityService;
