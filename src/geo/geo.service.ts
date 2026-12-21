import { BadRequestException, Injectable } from '@nestjs/common';

type NominatimItem = {
  display_name?: string;
  lat?: string;
  lon?: string;
};

@Injectable()
export class GeoService {
  private readonly headers = {
    Accept: 'application/json',
    'User-Agent': 'DQLT/1.0 (https://dqlt.qlvb.id.vn)',
  };

  async search(query: string) {
    const q = query.trim();
    if (q.length < 3) {
      throw new BadRequestException('Nhập ít nhất 3 ký tự để tìm địa chỉ');
    }
    const url = new URL('https://nominatim.openstreetmap.org/search');
    url.searchParams.set('q', q);
    url.searchParams.set('format', 'jsonv2');
    url.searchParams.set('addressdetails', '0');
    url.searchParams.set('limit', '6');
    url.searchParams.set('countrycodes', 'vn');
    const items = await this.fetchJson<NominatimItem[]>(url);
    return items
      .filter((item) => item.lat && item.lon && item.display_name)
      .map((item) => ({
        label: item.display_name as string,
        lat: Number(item.lat),
        lng: Number(item.lon),
      }));
  }

  async reverse(lat: number, lng: number) {
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      throw new BadRequestException('Tọa độ không hợp lệ');
    }
    const url = new URL('https://nominatim.openstreetmap.org/reverse');
    url.searchParams.set('lat', String(lat));
    url.searchParams.set('lon', String(lng));
    url.searchParams.set('format', 'jsonv2');
    const item = await this.fetchJson<NominatimItem>(url);
    return {
      label: item.display_name || `${lat.toFixed(6)}, ${lng.toFixed(6)}`,
      lat,
      lng,
    };
  }

  private async fetchJson<T>(url: URL): Promise<T> {
    const response = await fetch(url, { headers: this.headers });
    if (!response.ok) {
      throw new BadRequestException('Không tìm được vị trí trên bản đồ');
    }
    return (await response.json()) as T;
  }
}
