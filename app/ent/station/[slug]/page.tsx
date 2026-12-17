import StationPage, { stationMetadata, stationParams } from '../../../../components/dept/StationPage';

export const dynamicParams = false;
export const generateStaticParams = () => stationParams('ent');
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) { return stationMetadata('ent', (await params).slug); }
export default async function Page({ params }: Props) { return <StationPage k="ent" slug={(await params).slug} />; }
