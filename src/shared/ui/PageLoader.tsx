import './PageLoader.css';

interface PageLoaderProps {
  /** 스크린 리더에도 읽히는 안내 문구 */
  label?: string;
}

/** 지연 로딩(Suspense) 중 표시하는 페이지 로딩 표시 */
const PageLoader = ({ label = '페이지를 불러오는 중...' }: PageLoaderProps) => (
  <div className="page-loader" role="status" aria-live="polite">
    <div className="page-loader-spinner" aria-hidden="true" />
    <p className="page-loader-text">{label}</p>
  </div>
);

export default PageLoader;
