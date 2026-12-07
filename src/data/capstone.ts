export interface CapstoneBlank {
  id: number;
  hint: string;
  officialAnswer: string;
  acceptedAnswers: string[];
}

export interface CapstoneSegment {
  type: 'text' | 'blank';
  value?: string;
  blankId?: number;
}

export interface CapstoneScenario {
  id: string;
  title: string;
  subtitle: string;
  segments: CapstoneSegment[];
  blanks: CapstoneBlank[];
}

export const CAPSTONE_SCENARIOS: CapstoneScenario[] = [
  {
    id: 'ocean-export',
    title: 'Tình huống 1: Xuất khẩu đường biển',
    subtitle: 'Hoàn thành email gửi đối tác về bộ chứng từ và lịch trình lô hàng FCL xuất khẩu từ Hải Phòng.',
    segments: [
      { type: 'text', value: 'Dear Partner, please find attached the ' },
      { type: 'blank', blankId: 1 },
      { type: 'text', value: ' and ' },
      { type: 'blank', blankId: 2 },
      { type: 'text', value: " for our 1x40'HC " },
      { type: 'blank', blankId: 3 },
      { type: 'text', value: ' shipment under ' },
      { type: 'blank', blankId: 4 },
      { type: 'text', value: ' terms. The ' },
      { type: 'blank', blankId: 5 },
      { type: 'text', value: ' from Hai Phong ' },
      { type: 'blank', blankId: 6 },
      { type: 'text', value: ' is next Monday. Kindly arrange ' },
      { type: 'blank', blankId: 7 },
      { type: 'text', value: ' promptly upon arrival to avoid ' },
      { type: 'blank', blankId: 8 },
      { type: 'text', value: '.' },
    ],
    blanks: [
      {
        id: 1,
        hint: 'Vận đơn đường biển',
        officialAnswer: 'B/L',
        acceptedAnswers: ['b/l', 'bill of lading', 'bl'],
      },
      {
        id: 2,
        hint: 'Hóa đơn thương mại',
        officialAnswer: 'CI',
        acceptedAnswers: ['ci', 'commercial invoice'],
      },
      {
        id: 3,
        hint: 'Hàng nguyên container',
        officialAnswer: 'FCL',
        acceptedAnswers: ['fcl', 'full container load'],
      },
      {
        id: 4,
        hint: 'Điều kiện giao lên tàu tại cảng đi',
        officialAnswer: 'FOB',
        acceptedAnswers: ['fob', 'free on board'],
      },
      {
        id: 5,
        hint: 'Thời gian khởi hành dự kiến',
        officialAnswer: 'ETD',
        acceptedAnswers: ['etd', 'estimated time of departure'],
      },
      {
        id: 6,
        hint: 'Cảng xếp hàng',
        officialAnswer: 'POL',
        acceptedAnswers: ['pol', 'port of loading'],
      },
      {
        id: 7,
        hint: 'Thông quan hải quan',
        officialAnswer: 'Customs clearance',
        acceptedAnswers: ['customs clearance', 'clearance'],
      },
      {
        id: 8,
        hint: 'Phí lưu container tại bãi cảng',
        officialAnswer: 'DEM / Demurrage',
        acceptedAnswers: ['dem', 'demurrage', 'dem / demurrage', 'dem/demurrage'],
      },
    ],
  },
  {
    id: 'air-door-delivery',
    title: 'Tình huống 2: Hàng không & Giao nhận tận nơi',
    subtitle: 'Hoàn thành email xác nhận cước hàng không và chứng từ bàn giao sau khi dỡ hàng.',
    segments: [
      { type: 'text', value: 'For this urgent air shipment, freight is calculated based on ' },
      { type: 'blank', blankId: 9 },
      { type: 'text', value: '. Please send us the signed ' },
      { type: 'blank', blankId: 10 },
      { type: 'text', value: ' once the truck finishes unloading.' },
    ],
    blanks: [
      {
        id: 9,
        hint: 'Trọng lượng tính cước',
        officialAnswer: 'CW / Chargeable weight',
        acceptedAnswers: ['cw', 'chargeable weight', 'cw / chargeable weight', 'cw/chargeable weight'],
      },
      {
        id: 10,
        hint: 'Biên bản xác nhận đã giao hàng',
        officialAnswer: 'POD (Proof of Delivery)',
        acceptedAnswers: ['pod', 'proof of delivery', 'pod (proof of delivery)'],
      },
    ],
  },
];

