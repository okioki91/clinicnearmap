import SidoPage, { sidoMetadata, sidoParams } from '../../../components/dept/SidoPage';

export const dynamicParams = false;
export const generateStaticParams = () => sidoParams('derm');
type Props = { params: Promise<{ sido: string }> };
export async function generateMetadata({ params }: Props) { return sidoMetadata('derm', (await params).sido); }
export default async function Page({ params }: Props) { return <SidoPage k="derm" slug={(await params).sido} />; }
