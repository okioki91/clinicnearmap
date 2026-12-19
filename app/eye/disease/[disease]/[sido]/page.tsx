import { DiseaseSido, sidoDiseaseMetadata } from '../../../../../components/dept/DiseasePage';

// 시도 질병 페이지도 처음 열릴 때 만들어 다음 배포까지 저장한다. 없는 조합은 404.
export const dynamicParams = true;
export const dynamic = 'force-static';
export const generateStaticParams = () => [];
type Props = { params: Promise<{ disease: string; sido: string }> };
export async function generateMetadata({ params }: Props) { return sidoDiseaseMetadata('eye', await params); }
export default async function Page({ params }: Props) { return <DiseaseSido k="eye" p={await params} />; }
