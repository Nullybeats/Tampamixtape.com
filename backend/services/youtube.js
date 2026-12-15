const axios = require('axios');

const YOUTUBE_API_BASE = 'https://www.googleapis.com/youtube/v3';

async function searchChannel(query) {
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) {
    console.warn('YouTube API key not configured');
    return [];
  }

  try {
    const response = await axios.get(`${YOUTUBE_API_BASE}/search`, {
      params: {
        key: apiKey,
        q: query,
        type: 'channel',
        part: 'snippet',
        maxResults: 5,
      },
    });
    return response.data.items || [];
  } catch (error) {
    console.error('YouTube search error:', error.message);
    return [];
  }
}

async function getChannelStats(channelId) {
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) {
    return null;
  }

  try {
    const response = await axios.get(`${YOUTUBE_API_BASE}/channels`, {
      params: {
        key: apiKey,
        id: channelId,
        part: 'snippet,statistics,brandingSettings',
      },
    });

    const channel = response.data.items?.[0];
    if (!channel) return null;

    return {
      platform: 'youtube',
      id: channel.id,
      name: channel.snippet?.title,
      description: channel.snippet?.description,
      image: channel.snippet?.thumbnails?.high?.url,
      subscribers: parseInt(channel.statistics?.subscriberCount || 0),
      totalViews: parseInt(channel.statistics?.viewCount || 0),
      videoCount: parseInt(channel.statistics?.videoCount || 0),
      url: `https://youtube.com/channel/${channel.id}`,
    };
  } catch (error) {
    console.error('YouTube getChannelStats error:', error.message);
    return null;
  }
}

async function searchVideos(query, maxResults = 10) {
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) {
    return [];
  }

  try {
    // Search for videos
    const searchResponse = await axios.get(`${YOUTUBE_API_BASE}/search`, {
      params: {
        key: apiKey,
        q: query,
        type: 'video',
        part: 'snippet',
        maxResults,
        videoCategoryId: '10', // Music category
      },
    });

    const videoIds = searchResponse.data.items?.map(item => item.id.videoId).join(',');
    if (!videoIds) return [];

    // Get video statistics
    const statsResponse = await axios.get(`${YOUTUBE_API_BASE}/videos`, {
      params: {
        key: apiKey,
        id: videoIds,
        part: 'statistics,snippet',
      },
    });

    return statsResponse.data.items?.map(video => ({
      id: video.id,
      title: video.snippet?.title,
      thumbnail: video.snippet?.thumbnails?.high?.url,
      views: parseInt(video.statistics?.viewCount || 0),
      likes: parseInt(video.statistics?.likeCount || 0),
      comments: parseInt(video.statistics?.commentCount || 0),
      publishedAt: video.snippet?.publishedAt,
      url: `https://youtube.com/watch?v=${video.id}`,
    })) || [];
  } catch (error) {
    console.error('YouTube searchVideos error:', error.message);
    return [];
  }
}

/**
 * Pull an 11-character YouTube video id out of a URL or bare id.
 * Accepts watch?v=, youtu.be/, shorts/, embed/, live/ and plain ids.
 */
function parseYoutubeId(input) {
  if (!input || typeof input !== 'string') return null;
  const trimmed = input.trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(trimmed)) return trimmed;
  let url;
  try {
    url = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^www\.|^m\.|^music\./, '');
  if (host === 'youtu.be') {
    const id = url.pathname.slice(1).split('/')[0];
    return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
  }
  if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    const v = url.searchParams.get('v');
    if (v && /^[A-Za-z0-9_-]{11}$/.test(v)) return v;
    const m = url.pathname.match(/^\/(?:shorts|embed|live|v)\/([A-Za-z0-9_-]{11})/);
    if (m) return m[1];
  }
  return null;
}

/** ISO-8601 duration (PT1H2M3S) to seconds. */
function parseIsoDuration(iso) {
  if (!iso || typeof iso !== 'string') return null;
  const m = iso.match(/^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
  if (!m) return null;
  const [, d, h, min, s] = m.map((x) => parseInt(x || '0', 10));
  return d * 86400 + h * 3600 + min * 60 + s;
}

/**
 * Metadata for a single video, used by the TV channel editor.
 * With YOUTUBE_API_KEY: title, duration and the embeddable flag from the Data API.
 * Without it: title from oEmbed; duration must be entered by hand.
 */
const STATIC_TITLE_CUES = /\b(official audio|audio|lyric video|lyrics|visuali[sz]er|slowed|sped up|reverb|full album|ep stream|topic)\b/i;

/**
 * Guess whether a "video" is really cover art with audio. YouTube publishes
 * three frame grabs at 25/50/75% (1.jpg, 2.jpg, 3.jpg); if they are nearly
 * identical the picture never moves. Title and channel cues add to the score.
 * Returns { likelyStatic, score (0-1), frameDiff, reasons[] }.
 */
async function assessStaticArt(youtubeId, details = {}) {
  const reasons = [];
  let score = 0;
  const title = details.title || '';
  const channelTitle = details.channelTitle || '';
  if (/ - Topic$/.test(channelTitle)) { score += 0.6; reasons.push('Uploaded by an auto-generated "Topic" channel'); }
  const cue = title.match(STATIC_TITLE_CUES);
  if (cue) { score += 0.35; reasons.push(`Title says "${cue[0]}"`); }

  let frameDiff = null;
  try {
    const jpeg = require('jpeg-js');
    const frames = await Promise.all([1, 2, 3].map((n) =>
      axios.get(`https://i.ytimg.com/vi/${youtubeId}/${n}.jpg`, { responseType: 'arraybuffer', timeout: 6000 })
        .then((r) => jpeg.decode(Buffer.from(r.data), { useTArray: true, formatAsRGBA: true }))));
    const luma = (f) => { const out = new Float32Array(f.width * f.height); for (let i = 0, j = 0; i < f.data.length; i += 4, j++) out[j] = 0.299 * f.data[i] + 0.587 * f.data[i + 1] + 0.114 * f.data[i + 2]; return out; };
    const L = frames.map(luma);
    const diff = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return s / a.length; };
    frameDiff = Math.max(diff(L[0], L[1]), diff(L[1], L[2]), diff(L[0], L[2]));
    if (frameDiff < 3) { score += 0.7; reasons.push('The picture does not change across the video'); }
    else if (frameDiff < 8) { score += 0.3; reasons.push('The picture barely changes across the video'); }
  } catch (error) {
    reasons.push('Could not compare frames');
  }
  return { likelyStatic: score >= 0.6, score: Math.min(1, Number(score.toFixed(2))), frameDiff: frameDiff === null ? null : Number(frameDiff.toFixed(1)), reasons };
}

async function getVideoDetails(youtubeId) {
  const apiKey = process.env.YOUTUBE_API_KEY;
  const base = {
    youtubeId,
    url: `https://www.youtube.com/watch?v=${youtubeId}`,
    thumbnail: `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`,
  };

  if (apiKey) {
    const response = await axios.get(`${YOUTUBE_API_BASE}/videos`, {
      params: { key: apiKey, id: youtubeId, part: 'snippet,contentDetails,status' },
    });
    const video = response.data.items?.[0];
    if (!video) return null;
    return {
      ...base,
      title: video.snippet?.title || youtubeId,
      channelTitle: video.snippet?.channelTitle || null,
      thumbnail: video.snippet?.thumbnails?.high?.url || base.thumbnail,
      durationSeconds: parseIsoDuration(video.contentDetails?.duration),
      embeddable: video.status?.embeddable !== false,
      privacyStatus: video.status?.privacyStatus || null,
      source: 'data-api',
    };
  }

  // No API key: oEmbed gives us the title and confirms the video exists and allows embedding.
  try {
    const response = await axios.get('https://www.youtube.com/oembed', {
      params: { url: base.url, format: 'json' },
      timeout: 8000,
    });
    return {
      ...base,
      title: response.data?.title || youtubeId,
      channelTitle: response.data?.author_name || null,
      thumbnail: response.data?.thumbnail_url || base.thumbnail,
      durationSeconds: null,
      embeddable: true,
      privacyStatus: null,
      source: 'oembed',
    };
  } catch (error) {
    if (error.response && [401, 403].includes(error.response.status)) {
      return { ...base, title: youtubeId, durationSeconds: null, embeddable: false, source: 'oembed' };
    }
    if (error.response && error.response.status === 404) return null;
    throw error;
  }
}

async function getArtistYouTubeStats(artistName) {
  try {
    // Search for the artist's channel
    const channels = await searchChannel(`${artistName} official`);
    const channel = channels[0];

    let channelStats = null;
    if (channel) {
      channelStats = await getChannelStats(channel.id.channelId);
    }

    // Search for music videos
    const videos = await searchVideos(`${artistName} official music video`, 10);
    const totalVideoViews = videos.reduce((sum, v) => sum + v.views, 0);

    return {
      platform: 'youtube',
      channelId: channelStats?.id || null,
      channelName: channelStats?.name || null,
      subscribers: channelStats?.subscribers || 0,
      totalChannelViews: channelStats?.totalViews || 0,
      topVideos: videos.slice(0, 5),
      totalVideoViews,
      url: channelStats?.url || null,
    };
  } catch (error) {
    console.error('YouTube getArtistYouTubeStats error:', error.message);
    return {
      platform: 'youtube',
      error: error.message,
      subscribers: 0,
      totalChannelViews: 0,
      totalVideoViews: 0,
      topVideos: [],
    };
  }
}

module.exports = {
  assessStaticArt,
  parseYoutubeId,
  parseIsoDuration,
  getVideoDetails,
  searchChannel,
  getChannelStats,
  searchVideos,
  getArtistYouTubeStats,
};
