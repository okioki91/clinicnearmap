import SgguPage, { sgguMetadata, sgguParams } from '../../../../components/dept/SgguPage';

export const dynamicParams = false;
export const generateStaticParams = () => sgguParams('ent');
type Props = { params: Promise<{ sido: string; sggu: string }> };
export async function generateMetadata({ params }: Props) { return sgguMetadata('ent', await params); }
export default async function Page({ params }: Props) { return <SgguPage k="ent" p={await params} />; }
