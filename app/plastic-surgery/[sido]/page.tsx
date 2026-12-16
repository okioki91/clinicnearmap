import SidoPage, { sidoMetadata, sidoParams } from '../../../components/dept/SidoPage';

export const dynamicParams = false;
export const generateStaticParams = () => sidoParams('plastic');
type Props = { params: Promise<{ sido: string }> };
export async function generateMetadata({ params }: Props) { return sidoMetadata('plastic', (await params).sido); }
export default async function Page({ params }: Props) { return <SidoPage k="plastic" slug={(await params).sido} />; }
