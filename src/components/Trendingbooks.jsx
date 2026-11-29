import React, { useState, useEffect, useCallback } from 'react';
import { Heart, Star } from './Icons';
import { recAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import './Trendingbooks.css';

export default function TrendingBooks({ onSelectBook, onReadBook }) {
  const [books, setBooks] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const { toggleWishlist, isBookWishlisted } = useAuth();

  // Fetch AI-generated trending books from backend
  const fetchTrendingBooks = useCallback(async () => {
    try {
      setLoading(true);
      const data = await recAPI.getTrending(8);
      if (Array.isArray(data) && data.length > 0) {
        setBooks(data);
        setCurrentIndex(0);
      }
    } catch (err) {
      console.warn('Could not fetch AI trending books:', err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTrendingBooks();
  }, [fetchTrendingBooks]);

  // Auto-rotate every 6 seconds — #1 Trending → #2 Trending → ...
  useEffect(() => {
    if (books.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % books.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [books.length]);

  if (loading) {
    return (
      <div className="trending-container">
        <h2 className="trending-title">🔥 Trending Now</h2>
        <div style={{ textAlign: 'center', padding: '60px 0', color: 'rgba(255,255,255,0.8)' }}>
          <div style={{ fontSize: 32, marginBottom: 12 }}>📚</div>
          <p style={{ fontSize: 16 }}>Discovering what readers worldwide are buzzing about...</p>
        </div>
      </div>
    );
  }

  if (books.length === 0) return null;

  const currentBook = books[currentIndex] || books[0];
  const isWishlisted = isBookWishlisted(currentBook._id, currentBook.title);

  const handleWishlistClick = async (e) => {
    e.stopPropagation();
    await toggleWishlist(currentBook);
  };

  const handleReadClick = () => {
    if (onReadBook) {
      onReadBook(currentBook);
    } else if (onSelectBook) {
      onSelectBook(currentBook);
    }
  };

  // Build cover URL: try coverUrl, then coverImage, then Open Library by title
  const coverSrc =
    currentBook.coverUrl ||
    currentBook.coverImage ||
    `https://covers.openlibrary.org/b/title/${encodeURIComponent(currentBook.title)}-L.jpg`;

  return (
    <div className="trending-container">
      <h2 className="trending-title">🔥 Trending Now</h2>

      <div className="trending-content">
        <div className="trending-image-wrapper">
          <img
            src={coverSrc}
            alt={currentBook.title}
            className="trending-image"
            onError={(e) => {
              e.target.src = 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=400&q=80';
            }}
          />
        </div>

        <div className="trending-info">
          <div className="trending-text">
            <p className="trending-rank">
              #{currentIndex + 1} Trending
              {currentBook.genre ? ` · ${currentBook.genre}` : ''}
            </p>
            <h3 className="trending-book-title">{currentBook.title}</h3>
            <p className="trending-author">by {currentBook.author || 'Unknown Author'}</p>

            <div className="trending-rating">
              <div className="rating-stars">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    size={18}
                    className={
                      i < Math.round(currentBook.avgRating || currentBook.averageRating || 5)
                        ? 'star-filled'
                        : 'star-empty'
                    }
                    fill={
                      i < Math.round(currentBook.avgRating || currentBook.averageRating || 5)
                        ? 'currentColor'
                        : 'none'
                    }
                  />
                ))}
              </div>
              <span className="rating-count">
                {(currentBook.avgRating || currentBook.averageRating || 4.5).toFixed(1)} ·{' '}
                ({(currentBook.ratingCount || currentBook.ratingsCount || 100).toLocaleString()}+ reviews)
              </span>
            </div>

            <p className="trending-description">
              {currentBook.description ||
                'A compelling work of literature that readers across BookWise are actively discovering and sharing.'}
            </p>
          </div>

          <div className="trending-buttons">
            <button className="btn-read-now" onClick={handleReadClick}>
              Explore Book
            </button>
            <button
              className="btn-wishlist"
              onClick={handleWishlistClick}
              title={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
              style={isWishlisted ? { background: 'rgba(255,255,255,0.4)', color: '#ffd700' } : {}}
            >
              <Heart size={20} fill={isWishlisted ? 'currentColor' : 'none'} />
            </button>
            <button
              className="btn-read-now"
              style={{ background: 'rgba(255,255,255,0.15)', color: 'white', flex: '0 0 auto', padding: '12px 16px' }}
              onClick={fetchTrendingBooks}
              title="Refresh trending books"
            >
              🔄
            </button>
          </div>
        </div>
      </div>

      {/* Navigation dots — click to jump to any book */}
      <div className="trending-dots">
        {books.map((_, i) => (
          <button
            key={i}
            onClick={() => setCurrentIndex(i)}
            className={`dot ${i === currentIndex ? 'active' : ''}`}
            aria-label={`Trending #${i + 1}`}
          />
        ))}
      </div>
    </div>
  );
}