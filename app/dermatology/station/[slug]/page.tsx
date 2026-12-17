import StationPage, { stationMetadata, stationParams } from '../../../../components/dept/StationPage';

export const dynamicParams = false;
export const generateStaticParams = () => stationParams('derm');
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) { return stationMetadata('derm', (await params).slug); }
export default async function Page({ params }: Props) { return <StationPage k="derm" slug={(await params).slug} />; }
