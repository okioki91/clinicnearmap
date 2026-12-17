import StationPage, { stationMetadata, stationParams } from '../../../../components/dept/StationPage';

export const dynamicParams = false;
export const generateStaticParams = () => stationParams('internal');
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) { return stationMetadata('internal', (await params).slug); }
export default async function Page({ params }: Props) { return <StationPage k="internal" slug={(await params).slug} />; }
