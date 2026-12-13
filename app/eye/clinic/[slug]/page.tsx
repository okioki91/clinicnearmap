import ClinicPage, { clinicMetadata, clinicParams } from '../../../../components/dept/ClinicPage';

export const dynamicParams = false;
export const generateStaticParams = () => clinicParams('eye');
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) { return clinicMetadata('eye', (await params).slug); }
export default async function Page({ params }: Props) { return <ClinicPage k="eye" slug={(await params).slug} />; }
