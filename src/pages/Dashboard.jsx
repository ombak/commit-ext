import { useState, useEffect } from 'react'
import { getMyChannel } from '../services/youtubeService'
import { Users, PlaySquare, Eye, TrendingUp, ExternalLink } from 'lucide-react'

function Dashboard() {
  const [channel, setChannel] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    const fetchChannel = async () => {
      try {
        const data = await getMyChannel()
        setChannel(data)
      } catch (err) {
        setError('Failed to load channel data.')
        console.error(err)
      } finally {
        setLoading(false)
      }
    }
    fetchChannel()
  }, [])

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', padding: '24px' }}>
        <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Loading channel...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', padding: '24px' }}>
        <p style={{ fontSize: '13px', color: 'var(--accent)' }}>{error}</p>
      </div>
    )
  }

  const stats = channel ? [
    {
      icon: Users,
      label: 'Subscribers',
      value: parseInt(channel.statistics.subscriberCount).toLocaleString(),
    },
    {
      icon: PlaySquare,
      label: 'Videos',
      value: parseInt(channel.statistics.videoCount).toLocaleString(),
    },
    {
      icon: Eye,
      label: 'Total Views',
      value: parseInt(channel.statistics.viewCount).toLocaleString(),
    },
  ] : []

  return (
    <div style={{ padding: '20px 16px', display: 'flex', flexDirection: 'column', gap: '16px' }}>

      {/* Channel Card */}
      {channel && (
        <div style={{
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          borderRadius: '16px',
          padding: '16px',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
        }}>
          <img
            src={channel.snippet.thumbnails.default.url}
            alt={channel.snippet.title}
            style={{ width: '48px', height: '48px', borderRadius: '50%', objectFit: 'cover' }}
          />
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{
              fontSize: '15px',
              fontWeight: '600',
              color: 'var(--text-primary)',
              letterSpacing: '-0.01em',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}>
              {channel.snippet.title}
            </p>
            <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
              {channel.snippet.customUrl}
            </p>
          </div>

          <a
            href={`https://youtube.com/${channel.snippet.customUrl}`}
            target="_blank"
            rel="noreferrer"
            style={{ color: 'var(--text-muted)', flexShrink: 0, display: 'flex' }}
          >
            <ExternalLink size={16} strokeWidth={1.8} />
          </a>
        </div>
      )}

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
        {stats.map(({ icon: Icon, label, value }) => (
          <div key={label} style={{
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: '14px',
            padding: '14px 10px',
            textAlign: 'center',
          }}>
            <Icon size={18} color="var(--accent)" strokeWidth={1.8} style={{ margin: '0 auto 8px' }} />
            <p style={{ fontSize: '16px', fontWeight: '600', color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
              {value}
            </p>
            <p style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '2px', fontWeight: '500' }}>
              {label}
            </p>
          </div>
        ))}
      </div>

      {/* Quick Tips */}
      <div style={{
        background: 'var(--accent-soft)',
        border: '1px solid #fca5a580',
        borderRadius: '14px',
        padding: '14px 16px',
        display: 'flex',
        gap: '10px',
        alignItems: 'flex-start',
      }}>
        <TrendingUp size={16} color="var(--accent)" strokeWidth={2} style={{ flexShrink: 0, marginTop: '1px' }} />
        <p style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: '1.6' }}>
          Go to <strong>Comments</strong> to manage your video comments, reply to viewers, and organize with categories.
        </p>
      </div>
    </div>
  )
}

export default Dashboard
