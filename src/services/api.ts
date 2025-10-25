import type { 
  NetworkStats, 
  HealthResponse, 
  ThrottleRequest, 
  ThrottleResponse,
  Client,
  Event,
  GlobalStats 
} from '../types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:8000/ws';

export class NetGuardianAPI {
  static async getNetworkStats(): Promise<NetworkStats> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/network-stats`);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      return await response.json();
    } catch (error) {
      console.error('Failed to fetch network stats:', error);
      throw error;
    }
  }

  static async getHealth(): Promise<HealthResponse> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/health`);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      return await response.json();
    } catch (error) {
      console.error('Failed to fetch health status:', error);
      throw error;
    }
  }

  static async throttleDevice(request: ThrottleRequest): Promise<ThrottleResponse> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/throttle`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(request),
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      return await response.json();
    } catch (error) {
      console.error('Failed to throttle device:', error);
      throw error;
    }
  }

  static getWebSocketUrl(): string {
    return WS_URL;
  }
}

// WebSocket message parsing utility
export function parseWebSocketMessage(message: string): NetworkStats | null {
  try {
    const data = JSON.parse(message);
    
    // Validate the message structure
    if (!data.timestamp || !data.global || !Array.isArray(data.devices)) {
      console.warn('Invalid WebSocket message format:', data);
      return null;
    }
    
    return data as NetworkStats;
  } catch (error) {
    console.error('Failed to parse WebSocket message:', error);
    return null;
  }
}

// Transform backend data to frontend format
export function transformNetworkStatsToClients(stats: NetworkStats): Client[] {
  return stats.devices.map(device => ({
    ip: device.ip,
    mac: device.mac,
    hostname: device.hostname,
    status: device.status,
    liveDownload: device.down_mbps * 1_000_000, // Convert Mbps to bps
    liveUpload: device.up_mbps * 1_000_000, // Convert Mbps to bps
    downloadHistory: [], // This would be populated from historical data
  }));
}

export function transformNetworkStatsToGlobalStats(stats: NetworkStats): GlobalStats {
  return {
    totalDownload: stats.global.total_down_mbps * 1_000_000, // Convert Mbps to bps
    totalUpload: stats.global.total_up_mbps * 1_000_000, // Convert Mbps to bps
    timestamp: new Date(stats.timestamp),
  };
}

export function transformNetworkStatsToEvents(stats: NetworkStats): Event[] {
  return stats.events.map(eventMessage => ({
    timestamp: new Date(stats.timestamp),
    message: eventMessage,
    type: getEventType(eventMessage),
  }));
}

function getEventType(message: string): "throttle" | "unthrottle" | "info" {
  const lowerMessage = message.toLowerCase();
  if (lowerMessage.includes('throttle') && !lowerMessage.includes('unthrottle')) {
    return 'throttle';
  } else if (lowerMessage.includes('unthrottle')) {
    return 'unthrottle';
  }
  return 'info';
}

// Utility function to format bandwidth values
export function formatBandwidth(bps: number): string {
  if (bps < 1000) {
    return `${bps.toFixed(1)} bps`;
  } else if (bps < 1_000_000) {
    return `${(bps / 1000).toFixed(1)} Kbps`;
  } else if (bps < 1_000_000_000) {
    return `${(bps / 1_000_000).toFixed(1)} Mbps`;
  } else {
    return `${(bps / 1_000_000_000).toFixed(1)} Gbps`;
  }
}

// Default/mock data for development
export const mockNetworkStats: NetworkStats = {
  timestamp: Date.now(),
  global: {
    total_down_mbps: 45.2,
    total_up_mbps: 12.8,
  },
  devices: [
    {
      ip: '192.168.1.101',
      mac: '00:1B:44:11:3A:B7',
      hostname: 'laptop-1',
      down_mbps: 15.4,
      up_mbps: 5.2,
      status: 'normal',
    },
    {
      ip: '192.168.1.102',
      mac: '00:1B:44:11:3A:B8',
      hostname: 'phone-1',
      down_mbps: 8.9,
      up_mbps: 2.1,
      status: 'throttled',
    },
  ],
  events: [
    'Device 192.168.1.102 throttled due to high usage',
    'Network health check completed',
  ],
};