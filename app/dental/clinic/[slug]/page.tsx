import ClinicPage, { clinicMetadata } from '../../../../components/dept/ClinicPage';

// 치과는 약 2만 곳이라 배포할 때 모두 만들지 않고, 처음 열릴 때 만들어 다음 배포까지 저장해 둔다.
export const dynamicParams = true;
export const dynamic = 'force-static';
export const generateStaticParams = () => [];
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) { return clinicMetadata('dental', (await params).slug); }
export default async function Page({ params }: Props) { return <ClinicPage k="dental" slug={(await params).slug} />; }
