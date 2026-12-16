import SidoPage, { sidoMetadata, sidoParams } from '../../../components/dept/SidoPage';

export const dynamicParams = false;
export const generateStaticParams = () => sidoParams('ortho');
type Props = { params: Promise<{ sido: string }> };
export async function generateMetadata({ params }: Props) { return sidoMetadata('ortho', (await params).sido); }
export default async function Page({ params }: Props) { return <SidoPage k="ortho" slug={(await params).sido} />; }
