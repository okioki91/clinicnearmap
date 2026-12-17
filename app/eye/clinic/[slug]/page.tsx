import ClinicPage, { clinicMetadata, clinicParams } from '../../../../components/dept/ClinicPage';

// 목록에서 빠진 기관의 옛 주소는 시군구 목록으로 옮겨 보내야 해서, 미리 만들지 않은 주소도 받는다 (모르는 주소는 404).
export const dynamicParams = true;
export const dynamic = 'force-static';
export const generateStaticParams = () => clinicParams('eye');
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) { return clinicMetadata('eye', (await params).slug); }
export default async function Page({ params }: Props) { return <ClinicPage k="eye" slug={(await params).slug} />; }
