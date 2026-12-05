import { useEffect, useId, useRef, useState, type MouseEvent } from 'react';
import { postBookCancel, postBookLocation, type Book } from '@/shared/api';
import { useToast } from '@/shared/ui/toast';
import { DEFAULT_BOOK_COVER, handleCoverError } from '../lib/cover';
import './BookCard.css';

/**
 * 도서 카드 컴포넌트
 * 개별 도서의 정보를 카드 형태로 표시
 *
 * @param {Object} book - 도서 정보 객체
 * @param {string} book.title - 도서 제목
 * @param {string} book.author - 저자
 * @param {string} book.location - 도서 위치
 * @param {string} book.call_number - 청구기호
 * @param {string} book.barcode - 바코드
 * @param {string} book.image_url - 도서 이미지 URL
 * @param {boolean} book.available - 도서 대출 가능 여부
 * @param {boolean} book.misplaced - 도서 순서 잘못됨 여부
 * @param {boolean} book['wrong-location'] - 도서 잘못된 위치 여부
 */
const BookCard = ({ book }: { book: Book }) => {
  const [isGuiding, setIsGuiding] = useState(false);
  const [requestId, setRequestId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const toast = useToast();
  const modalMessageId = useId();

  /**
   * 도서 상태에 따른 클래스명과 텍스트를 반환하는 함수
   * @returns {Object} 상태 정보 객체
   */
  const getStatusInfo = () => {
    if (book.available) {
      return {
        className: 'status-available',
        text: '책 있음',
        color: 'green',
      };
    } else if (book['wrong-location']) {
      return {
        className: 'status-wrong-location',
        text: '위치 잘못됨',
        color: 'purple',
      };
    } else if (book.misplaced) {
      return {
        className: 'status-misplaced',
        text: '순서 바뀜',
        color: 'yellow',
      };
    } else {
      return {
        className: 'status-not-available',
        text: '책 없음',
        color: 'red',
      };
    }
  };

  const statusInfo = getStatusInfo();

  // 진행 중인 안내 요청 (언마운트 시 서버 쪽 요청이 남지 않도록 ref 로도 추적)
  const guideRef = useRef<{ active: boolean; requestId: string | null; barcode: string }>({
    active: false,
    requestId: null,
    barcode: book.barcode,
  });
  const mountedRef = useRef(true);
  const cancelButtonRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  // 안내 중에 카드가 사라지면(검색 결과 교체 등) 안내 요청을 취소한다
  useEffect(() => {
    mountedRef.current = true;
    const guide = guideRef.current;
    return () => {
      mountedRef.current = false;
      if (guide.active && guide.requestId) {
        void postBookCancel({
          id: guide.barcode,
          requestId: guide.requestId,
          timestamp: new Date().toISOString(),
        }).catch((err: unknown) => console.error('안내 취소 전송 실패:', err));
      }
    };
  }, []);

  // 모달이 열리면 취소 버튼으로 포커스 이동
  useEffect(() => {
    if (isGuiding) cancelButtonRef.current?.focus();
  }, [isGuiding, loading]);

  const handleInfoClick = async (e: MouseEvent) => {
    e.stopPropagation();
    guideRef.current = { active: true, requestId: null, barcode: book.barcode };
    setIsGuiding(true); // 모달 즉시 표시
    setLoading(true);
    try {
      const res = await postBookLocation({
        id: book.barcode,
        title: book.title,
        timestamp: new Date().toISOString(),
      });
      const id = res?.requestId ?? null;
      guideRef.current.requestId = id;
      // 응답 전에 카드가 언마운트됐다면 방금 생성된 안내 요청을 바로 취소한다
      if (!mountedRef.current) {
        if (id) {
          void postBookCancel({
            id: book.barcode,
            requestId: id,
            timestamp: new Date().toISOString(),
          }).catch((err: unknown) => console.error('안내 취소 전송 실패:', err));
        }
        return;
      }
      setRequestId(id);
      console.log('도서 위치 전송 완료:', book.title, res);
    } catch (err) {
      guideRef.current.active = false;
      console.error('도서 위치 전송 실패:', err);
      if (mountedRef.current) {
        toast.error('도서 안내 요청에 실패했습니다. 잠시 후 다시 시도해 주세요.');
        setIsGuiding(false);
      }
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  };

  const handleCancelGuide = async (e?: MouseEvent) => {
    e?.stopPropagation();
    // 안내 요청(book-click)이 아직 진행 중이면 requestId 가 없어 취소가 무시되므로 막는다
    if (loading) return;
    setLoading(true);
    try {
      await postBookCancel({
        id: book.barcode,
        requestId,
        timestamp: new Date().toISOString(),
      });
      console.log('안내 취소 전송 완료:', book.title);
    } catch (err) {
      console.error('안내 취소 전송 실패:', err);
      toast.error('안내 취소 요청에 실패했습니다.');
    } finally {
      guideRef.current.active = false;
      if (mountedRef.current) {
        setLoading(false);
        setIsGuiding(false);
        setRequestId(null);
        triggerRef.current?.focus();
      }
    }
  };

  return (
    <div className="book-card">
      {/* 도서 이미지 */}
      <div className="book-image-container">
        <img
          src={book.image_url || DEFAULT_BOOK_COVER}
          alt={`${book.title} 표지`}
          className="book-image"
          loading="lazy"
          onError={handleCoverError}
        />
        <div className="book-overlay">
          <button
            type="button"
            className="overlay-button"
            ref={triggerRef}
            onClick={handleInfoClick}
            aria-label={`${book.title} 도서 안내 요청`}
          >
            도서 안내
          </button>
        </div>
      </div>

      {/* 도서 정보 */}
      <div className="book-info">
        {/* 도서 제목 */}
        <h3 className="book-title" title={book.title}>
          {book.title}
        </h3>

        {/* 도서 상세 정보 */}
        <div className="book-details">
          <p className="book-author">
            <strong>저자:</strong> {book.author}
          </p>
          <p className="book-location">
            <strong>위치:</strong> {book.location}
          </p>
          {book.call_number && (
            <p className="book-call-number">
              <strong>청구기호:</strong> {book.call_number}
            </p>
          )}
          <p className="book-barcode">
            <strong>바코드:</strong> {book.barcode}
          </p>
        </div>

        {/* 도서 상태 표시 */}
        <div className={`book-status ${statusInfo.className}`}>
          <span
            className="status-indicator"
            style={{ backgroundColor: statusInfo.color }}
            aria-hidden="true"
          ></span>
          <span className="status-text">{statusInfo.text}</span>
        </div>
      </div>

      {isGuiding && (
        <div
          className="robot-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby={modalMessageId}
          onClick={handleCancelGuide}
          onKeyDown={(e) => {
            if (e.key === 'Escape') void handleCancelGuide();
          }}
        >
          <div className="robot-modal-inner" onClick={(e) => e.stopPropagation()}>
            <p id={modalMessageId} className="robot-modal-message" aria-live="polite">
              로봇이 안내중입니다. 잠시만 기다려 주세요.
            </p>
            <div className="robot-modal-actions">
              <button className="robot-wait-button" type="button" disabled>
                대기 중…
              </button>
              <button
                className="robot-cancel-button"
                type="button"
                ref={cancelButtonRef}
                onClick={handleCancelGuide}
                disabled={loading}
              >
                취소
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BookCard;
