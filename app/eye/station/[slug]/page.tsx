import StationPage, { stationMetadata, stationParams } from '../../../../components/dept/StationPage';

export const dynamicParams = false;
export const generateStaticParams = () => stationParams('eye');
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) { return stationMetadata('eye', (await params).slug); }
export default async function Page({ params }: Props) { return <StationPage k="eye" slug={(await params).slug} />; }
