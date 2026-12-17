import DiseaseLocal, { localMetadata } from '../../../../../../components/dept/DiseasePage';

// 지역 질병 페이지는 수가 많아 배포 때 모두 만들지 않고, 처음 열릴 때 만들어 다음 배포까지 저장한다. 없는 조합은 404.
export const dynamicParams = true;
export const dynamic = 'force-static';
export const generateStaticParams = () => [];
type Props = { params: Promise<{ disease: string; sido: string; sggu: string }> };
export async function generateMetadata({ params }: Props) { return localMetadata('ortho', await params); }
export default async function Page({ params }: Props) { return <DiseaseLocal k="ortho" p={await params} />; }
