import Hub, { hubMetadata } from '../../components/dept/Hub';

export const metadata = hubMetadata('dental');
export default function Page() { return <Hub k="dental" />; }
