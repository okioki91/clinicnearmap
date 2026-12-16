import StationPage, { stationMetadata, stationParams } from '../../../../components/dept/StationPage';

export const dynamicParams = false;
export const generateStaticParams = () => stationParams('korean');
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) { return stationMetadata('korean', (await params).slug); }
export default async function Page({ params }: Props) { return <StationPage k="korean" slug={(await params).slug} />; }
