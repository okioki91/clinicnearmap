import SgguPage, { sgguMetadata, sgguParams } from '../../../../components/dept/SgguPage';

export const dynamicParams = false;
export const generateStaticParams = () => sgguParams('derm');
type Props = { params: Promise<{ sido: string; sggu: string }> };
export async function generateMetadata({ params }: Props) { return sgguMetadata('derm', await params); }
export default async function Page({ params }: Props) { return <SgguPage k="derm" p={await params} />; }
