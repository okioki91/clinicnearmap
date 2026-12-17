import SidoPage, { sidoMetadata, sidoParams } from '../../../components/dept/SidoPage';

export const dynamicParams = false;
export const generateStaticParams = () => sidoParams('ent');
type Props = { params: Promise<{ sido: string }> };
export async function generateMetadata({ params }: Props) { return sidoMetadata('ent', (await params).sido); }
export default async function Page({ params }: Props) { return <SidoPage k="ent" slug={(await params).sido} />; }
