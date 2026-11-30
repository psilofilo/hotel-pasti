import type { MetadataRoute } from 'next';
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: process.env.HOTEL_NAME || 'Hotel', short_name: 'Pasti', start_url: '/', display: 'standalone',
    background_color: '#eaf2f3', theme_color: '#12304a',
  };
}
