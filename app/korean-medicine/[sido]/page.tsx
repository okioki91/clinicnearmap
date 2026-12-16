import SidoPage, { sidoMetadata, sidoParams } from '../../../components/dept/SidoPage';

export const dynamicParams = false;
export const generateStaticParams = () => sidoParams('korean');
type Props = { params: Promise<{ sido: string }> };
export async function generateMetadata({ params }: Props) { return sidoMetadata('korean', (await params).sido); }
export default async function Page({ params }: Props) { return <SidoPage k="korean" slug={(await params).sido} />; }
