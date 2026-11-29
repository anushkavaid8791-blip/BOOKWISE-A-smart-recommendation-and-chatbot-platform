import React, { useState, useEffect } from 'react';
import { recAPI } from '../services/api';
import './FavoriteAuthors.css';

// Static fallback avatars (generic placeholder images, rotated by index)
const AVATAR_POOL = [
  'https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=200&q=80',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80',
  'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=200&q=80',
  'https://images.unsplash.com/photo-1522529599102-193c0d76b5b6?auto=format&fit=crop&w=200&q=80'
];

export default function FavoriteAuthors({ onSelectAuthor }) {
  const [authors, setAuthors] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAuthors();
  }, []);

  const fetchAuthors = async () => {
    try {
      setLoading(true);
      const data = await recAPI.getFeaturedAuthors();
      if (Array.isArray(data) && data.length > 0) {
        setAuthors(data);
      }
    } catch (err) {
      console.warn('Could not fetch AI authors:', err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="authors-container">
        <div className="authors-header">
          <h2>Featured Authors</h2>
          <p>Discovering celebrated literary voices for you...</p>
        </div>
        <div style={{ textAlign: 'center', padding: '40px', color: '#c9724d', fontSize: 32 }}>📖</div>
      </div>
    );
  }

  if (authors.length === 0) return null;

  return (
    <div className="authors-container">
      <div className="authors-header">
        <h2>Featured Authors</h2>
        <p>Master storytellers whose pages have shaped generations of readers.</p>
      </div>

      <div className="authors-grid">
        {authors.map((author, idx) => (
          <div key={author.name || idx} className="author-card">
            <img
              src={AVATAR_POOL[idx % AVATAR_POOL.length]}
              alt={author.name}
              className="author-avatar"
            />
            <h3 className="author-name">{author.name}</h3>
            <span className="author-genre">{author.genre}</span>
            <p className="author-works">
              <strong>Key Works:</strong> {author.works}
            </p>
            {author.description && (
              <p style={{ fontSize: 13, color: '#666', margin: '0 0 12px', lineHeight: 1.5 }}>
                {author.description}
              </p>
            )}
            <button
              className="author-btn"
              onClick={() => onSelectAuthor && onSelectAuthor(author.searchQuery || author.name)}
            >
              Explore Works
            </button>
          </div>
        ))}
      </div>

      <div style={{ textAlign: 'center', marginTop: 20 }}>
        <button
          onClick={fetchAuthors}
          style={{
            background: 'transparent',
            border: '1.5px solid #c9724d',
            color: '#c9724d',
            borderRadius: 8,
            padding: '8px 24px',
            cursor: 'pointer',
            fontSize: 14,
            fontFamily: 'Georgia, serif'
          }}
        >
          🔄 Discover More Authors
        </button>
      </div>
    </div>
  );
}
