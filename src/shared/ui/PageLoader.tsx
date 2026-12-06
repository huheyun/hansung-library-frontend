import { Spinner } from './Spinner';

interface PageLoaderProps {
  /** 스크린 리더에도 읽히는 안내 문구 */
  label?: string;
}

/** 지연 로딩(Suspense) 중 표시하는 페이지 로딩 표시 */
const PageLoader = ({ label = '페이지를 불러오는 중...' }: PageLoaderProps) => (
  <div
    className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-gray-500"
    role="status"
    aria-live="polite"
  >
    <Spinner size="lg" className="text-primary-700" />
    <p className="text-sm">{label}</p>
  </div>
);

export { PageLoader };
export default PageLoader;
