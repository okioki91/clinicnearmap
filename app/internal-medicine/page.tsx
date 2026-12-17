import Hub, { hubMetadata } from '../../components/dept/Hub';

export const metadata = hubMetadata('internal');
export default function Page() { return <Hub k="internal" />; }
