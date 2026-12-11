import {
  Component,
  OnInit,
  OnDestroy,
  AfterViewInit,
  ViewChild,
  ElementRef,
  HostListener,
  signal,
  computed,
  inject,
  PLATFORM_ID,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';

export interface SkillItem {
  name: string;
  level: number;
  tag: string;
  detail: string;
}

export interface SkillGroup {
  id: 'mobile' | 'frontend' | 'backend' | 'integrations';
  title: string;
  subtitle: string;
  accent: string;
  skills: SkillItem[];
}

export interface FlowNode {
  label: string;
  sub: string;
  latencyMs: number;
}

export interface ProjectItem {
  id: string;
  title: string;
  category: 'Mobile' | 'Full-Stack' | 'Enterprise API' | 'POS & Retail';
  badge: string;
  summary: string;
  architecture: string;
  impact: string[];
  stack: string[];
  metrics: { label: string; value: string }[];
  flow: FlowNode[];
  samplePayload: string;
}

export interface ExperienceItem {
  period: string;
  role: string;
  organization: string;
  region: string;
  highlights: string[];
  tags: string[];
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
}

@Component({
  selector: 'app-portfolio',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './portfolio.component.html',
  styleUrls: ['./portfolio.component.scss'],
})
export class PortfolioComponent implements OnInit, AfterViewInit, OnDestroy {
  private platformId = inject(PLATFORM_ID);

  @ViewChild('bgCanvas') bgCanvasRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('cliScroll') cliScrollRef!: ElementRef<HTMLDivElement>;

  // Navigation & UI State
  activeSection = signal<string>('hero');
  scrollProgress = signal<number>(0);
  mobileMenuOpen = signal<boolean>(false);
  toastMessage = signal<string | null>(null);

  // Typewriter State
  readonly roles = [
    'Full-Stack & Mobile Systems Architect',
    'Native Kotlin & Swift Engineer',
    'Angular & Enterprise API Specialist',
    'High-Throughput Payment & SMS Integrator',
  ];
  typedRole = signal<string>('');
  private roleIdx = 0;
  private charIdx = 0;
  private isDeleting = false;
  private typewriterTimer: ReturnType<typeof setTimeout> | null = null;

  // Telemetry Count-Up Signals
  statYears = signal<number>(0);
  statPlatforms = signal<number>(0);
  statUptime = signal<string>('0.0');
  statSystems = signal<number>(0);
  private statsAnimated = false;

  // Interactive CLI Terminal State
  cliInput = '';
  cliHistory = signal<{ prompt?: string; text: string; type: 'cmd' | 'out' | 'sys' | 'ok' }[]>([
    { text: 'FronzOS v4.2.0-LTS (Tagbilaran-Node) — Ready.', type: 'sys' },
    { text: 'Type "help" or click a command chip below to inspect profile.', type: 'out' },
  ]);
  private cmdHistory: string[] = [];
  private cmdPointer = -1;

  // Skill Matrix Filtering
  selectedSkillGroup = signal<'all' | 'mobile' | 'frontend' | 'backend' | 'integrations'>('all');

  readonly skillGroups: SkillGroup[] = [
    {
      id: 'mobile',
      title: 'Mobile Engineering',
      subtitle: 'Native Android & iOS Production Apps',
      accent: '#38bdf8',
      skills: [
        { name: 'Kotlin (Android)', level: 96, tag: 'Native', detail: 'Credential Manager, FCM, WebView Bridges' },
        { name: 'Swift / iOS & TestFlight', level: 92, tag: 'iOS', detail: 'Sign in with Apple, App Store Connect' },
        { name: 'Push & Token Sync', level: 94, tag: 'Realtime', detail: 'FCM, SharedPreferences & localStorage sync' },
        { name: 'Mobile Hardware & QR', level: 90, tag: 'Camera', detail: 'High-speed barcode/QR scanner pipelines' },
      ],
    },
    {
      id: 'frontend',
      title: 'Frontend Web',
      subtitle: 'Reactive SPAs & Operational Dashboards',
      accent: '#34d399',
      skills: [
        { name: 'Angular & TypeScript', level: 96, tag: 'Core', detail: 'Signals, Standalone Components, RxJS' },
        { name: 'Tailwind CSS & Bootstrap', level: 95, tag: 'UI/UX', detail: 'Responsive dashboards & design systems' },
        { name: 'JavaScript & jQuery', level: 94, tag: 'Web', detail: 'Legacy-to-modern AJAX portal bridges' },
        { name: 'HTML5 / SCSS / Canvas', level: 93, tag: 'Motion', detail: 'Interactive visualizations & POS UIs' },
      ],
    },
    {
      id: 'backend',
      title: 'Backend & Databases',
      subtitle: 'High-Availability APIs & Transactional Data',
      accent: '#818cf8',
      skills: [
        { name: 'PHP / Laravel / CodeIgniter', level: 96, tag: 'Enterprise', detail: 'Multi-region REST APIs & auth flows' },
        { name: 'Microsoft SQL Server', level: 93, tag: 'MSSQL', detail: 'Stored procedures, ledger & audit logs' },
        { name: 'Python / FastAPI / Uvicorn', level: 88, tag: 'Async', detail: 'Microservices & local AI orchestration' },
        { name: 'REST & Webhook Security', level: 94, tag: 'Security', detail: 'HMAC signatures, JWT, OAuth2 / OIDC' },
      ],
    },
    {
      id: 'integrations',
      title: 'Gateways & AI Tooling',
      subtitle: 'Telecom, Fintech & Local LLM Workflows',
      accent: '#f472b6',
      skills: [
        { name: 'MPAY Fintech Gateway', level: 94, tag: 'Payments', detail: 'Macau/HK mobile payment reconciliation' },
        { name: 'Multi-Carrier SMS APIs', level: 96, tag: 'Telecom', detail: 'SmartToneAPI, SMSAPI & AliCloud Dysmsapi' },
        { name: 'Ollama & Local LLMs', level: 87, tag: 'AI', detail: 'Local inference endpoints & agent workflows' },
        { name: 'E-Commerce & COD Logistics', level: 91, tag: 'Commerce', detail: 'J&T Express tracking & order pipelines' },
      ],
    },
  ];

  filteredSkillGroups = computed(() => {
    const filter = this.selectedSkillGroup();
    if (filter === 'all') return this.skillGroups;
    return this.skillGroups.filter((g) => g.id === filter);
  });

  // Projects & Case Study Simulator
  selectedProjectCategory = signal<string>('All');
  readonly projectCategories = ['All', 'Mobile', 'Enterprise API', 'POS & Retail', 'Full-Stack'];

  readonly projects: ProjectItem[] = [
    {
      id: 'owtel-mobile',
      title: 'OWTEL Store Cross-Platform Mobile Suite',
      category: 'Mobile',
      badge: 'iOS & Android Production',
      summary:
        'Consumer telecom & digital store application serving Hong Kong and Macau users with unified SSO, instant push notifications, and native-to-web session persistence.',
      architecture:
        'Built native Kotlin Android and Swift iOS shells synchronized with hybrid web commerce views via deterministic localStorage/SharedPreferences bridges.',
      impact: [
        'Implemented Google Credential Manager & Sign in with Apple for frictionless onboarding.',
        'Engineered zero-drop FCM push token registration and cross-origin session sync.',
        'Managed end-to-end TestFlight and Play Store release pipelines.',
      ],
      stack: ['Kotlin', 'Swift', 'Sign in with Apple', 'Google Credential Manager', 'FCM', 'WebView Bridge'],
      metrics: [
        { label: 'Regions', value: 'HK & Macau' },
        { label: 'Auth Flow', value: '< 1.2s SSO' },
        { label: 'Platforms', value: 'iOS + Android' },
      ],
      flow: [
        { label: 'Kotlin / Swift Client', sub: 'Apple / Google ID Token', latencyMs: 42 },
        { label: 'Auth & Bridge Service', sub: 'JWT Mint + FCM Bind', latencyMs: 68 },
        { label: 'WebView Sync Layer', sub: 'localStorage Hydration', latencyMs: 19 },
        { label: '200 OK Session Active', sub: 'Storefront Ready', latencyMs: 12 },
      ],
      samplePayload: `{
  "event": "AUTH_BRIDGE_SYNC",
  "provider": "apple_oauth2",
  "region": "HK",
  "fcm_bound": true,
  "session_ttl": 86400
}`,
    },
    {
      id: 'sms-gateway',
      title: 'Multi-Region SMS Gateway & Telemetry Console',
      category: 'Enterprise API',
      badge: 'High-Throughput Telecom',
      summary:
        'Centralized OTP and transactional messaging router connecting Hong Kong and Macau CRM endpoints across SmartTone, SMSAPI, and Alibaba Cloud Dysmsapi.',
      architecture:
        'PHP/Laravel routing engine with automatic carrier failover, MSSQL transactional audit logging, and real-time Bootstrap/jQuery delivery analytics.',
      impact: [
        'Unified 3 distinct carrier APIs behind a single normalized dispatch contract.',
        'Logged granular carrier status codes and delivery latency in MSSQL.',
        'Reduced OTP delivery failures via intelligent regional carrier fallback.',
      ],
      stack: ['PHP', 'Laravel', 'MSSQL', 'SmartToneAPI', 'AliCloud Dysmsapi', 'SMSAPI', 'jQuery'],
      metrics: [
        { label: 'Carriers', value: '3 Gateways' },
        { label: 'Audit Logs', value: 'MSSQL ACID' },
        { label: 'Failover', value: 'Auto-Route' },
      ],
      flow: [
        { label: 'CRM Dispatch Request', sub: 'POST /v1/sms/send', latencyMs: 14 },
        { label: 'Carrier Router Engine', sub: 'Prefix + Health Check', latencyMs: 22 },
        { label: 'AliCloud / SmartTone', sub: 'Upstream SMSC Push', latencyMs: 115 },
        { label: 'MSSQL Audit Commit', sub: 'Status: DELIVERED', latencyMs: 18 },
      ],
      samplePayload: `{
  "msg_id": "tx_984102_hk",
  "route": "AliCloud_Dysmsapi",
  "fallback_armed": true,
  "mssql_logged": true,
  "delivery_ms": 169
}`,
    },
    {
      id: 'retail-pos',
      title: 'Retail POS & Camera QR Inventory System',
      category: 'POS & Retail',
      badge: 'Omnichannel Retail',
      summary:
        'Browser-based Point of Sale terminal engineered for rapid counter checkout using device camera QR scanning, instant SKU search, and shift reconciliation.',
      architecture:
        'Angular & TypeScript reactive storefront with hardware/camera barcode decoding, offline-resilient cart state, and real-time stock deduction.',
      impact: [
        'Eliminated dedicated laser scanner hardware via instant WebRTC camera QR decoding.',
        'Built keyboard-first cashier workflows with sub-50ms SKU and product name filtering.',
        'Integrated receipt generation, daily Z-reading summaries, and COD order dispatch.',
      ],
      stack: ['Angular', 'TypeScript', 'Tailwind CSS', 'WebRTC QR', 'REST API', 'MSSQL'],
      metrics: [
        { label: 'Scan Speed', value: '< 180ms' },
        { label: 'Search', value: 'Instant SKU' },
        { label: 'Hardware', value: 'Zero-Cost Cam' },
      ],
      flow: [
        { label: 'WebRTC Camera Frame', sub: 'QR / Barcode Decode', latencyMs: 35 },
        { label: 'Angular Signal Store', sub: 'Cart & Tax Calculation', latencyMs: 8 },
        { label: 'Inventory Ledger API', sub: 'Atomic Stock Lock', latencyMs: 44 },
        { label: 'Receipt & Shift Sync', sub: 'TX Committed', latencyMs: 16 },
      ],
      samplePayload: `{
  "terminal_id": "POS-TAG-01",
  "sku": "FMK-8842-BLK",
  "qty": 2,
  "scan_source": "webrtc_camera",
  "stock_remaining": 48
}`,
    },
    {
      id: 'mpay-commerce',
      title: 'Cross-Border MPAY Fintech & Commerce Portal',
      category: 'Full-Stack',
      badge: 'Fintech Integration',
      summary:
        'End-to-end digital payment checkout and merchant settlement portal supporting MPAY digital wallets across Macau and Hong Kong endpoints.',
      architecture:
        'Cryptographically signed payment initiation, asynchronous webhook verification, and automated ledger reconciliation.',
      impact: [
        'Implemented RSA/HMAC payload signing and replay-attack protection on callbacks.',
        'Built automated reconciliation tools matching gateway settlements with CRM orders.',
        'Delivered responsive merchant reporting with exportable financial breakdowns.',
      ],
      stack: ['PHP', 'Laravel', 'MPAY SDK', 'Angular', 'TypeScript', 'MSSQL'],
      metrics: [
        { label: 'Security', value: 'RSA / HMAC' },
        { label: 'Settlement', value: 'Auto-Webhook' },
        { label: 'Currency', value: 'MOP / HKD' },
      ],
      flow: [
        { label: 'Checkout Initiation', sub: 'RSA Signed Order', latencyMs: 28 },
        { label: 'MPAY Wallet Gateway', sub: 'User Biometric Auth', latencyMs: 140 },
        { label: 'Async Callback Hook', sub: 'Signature Verified', latencyMs: 31 },
        { label: 'Ledger & Fulfillment', sub: 'Order Marked PAID', latencyMs: 24 },
      ],
      samplePayload: `{
  "order_ref": "ORD-2026-7741",
  "gateway": "MPAY_MACAU",
  "signature_valid": true,
  "currency": "MOP",
  "state": "SETTLED"
}`,
    },
  ];

  filteredProjects = computed(() => {
    const cat = this.selectedProjectCategory();
    if (cat === 'All') return this.projects;
    return this.projects.filter((p) => p.category === cat);
  });

  // Active Case Study Modal & Packet Flow Simulation
  activeProject = signal<ProjectItem | null>(null);
  simulatingFlow = signal<boolean>(false);
  activeFlowStep = signal<number>(-1);
  totalSimLatency = signal<number>(0);
  private simTimers: ReturnType<typeof setTimeout>[] = [];

  // Experience Timeline
  readonly experiences: ExperienceItem[] = [
    {
      period: '2023 — Present',
      role: 'Senior Full-Stack & Mobile Systems Developer',
      organization: 'Cross-Border Telecom & Digital Commerce Platforms',
      region: 'Hong Kong / Macau / Philippines (Remote)',
      highlights: [
        'Architect and maintain native Android (Kotlin) and iOS (Swift) storefront applications.',
        'Engineered multi-carrier SMS dispatch gateways (SmartTone, AliCloud, SMSAPI) and MPAY fintech integrations.',
        'Developed high-concurrency PHP/Laravel APIs backed by Microsoft SQL Server.',
      ],
      tags: ['Kotlin', 'Swift', 'Laravel', 'MSSQL', 'MPAY', 'AliCloud'],
    },
    {
      period: '2021 — Present',
      role: 'Founder & Lead Software Architect',
      organization: 'Rofdek Software & FMK Retail Systems',
      region: 'Tagbilaran City, Bohol, Philippines',
      highlights: [
        'Designed Angular & TypeScript Point of Sale (POS) systems with camera QR scanning and inventory control.',
        'Built e-commerce storefronts with automated Cash-on-Delivery (COD) courier logistics.',
        'Integrated local Python FastAPI & Ollama LLM services for internal developer automation.',
      ],
      tags: ['Angular', 'TypeScript', 'FastAPI', 'Ollama', 'POS', 'E-Commerce'],
    },
    {
      period: '2018 — 2021',
      role: 'Full-Stack Web & Database Developer',
      organization: 'Enterprise CRM & Custom Business Applications',
      region: 'Philippines',
      highlights: [
        'Delivered custom ERP, inventory, and billing dashboards using PHP, CodeIgniter, Bootstrap, and jQuery.',
        'Optimized relational schemas and complex reporting queries across MSSQL and MySQL.',
      ],
      tags: ['PHP', 'CodeIgniter', 'JavaScript', 'Bootstrap', 'SQL'],
    },
  ];

  // Contact Form State
  contactForm = {
    name: '',
    email: '',
    scope: 'Full-Stack / Angular Web App',
    message: '',
  };
  formSubmitted = signal<boolean>(false);

  // Canvas & Animation Internals
  private animFrameId: number | null = null;
  private particles: Particle[] = [];
  private mouse = { x: -9999, y: -9999 };
  private matrixOverdrive = false;
  private revealObserver: IntersectionObserver | null = null;

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.startTypewriter();
    }
  }

  ngAfterViewInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.initCanvas();
      this.initRevealObserver();
      setTimeout(() => this.triggerStatsCountUp(), 450);
    }
  }

  ngOnDestroy(): void {
    if (this.typewriterTimer) clearTimeout(this.typewriterTimer);
    if (this.animFrameId !== null) cancelAnimationFrame(this.animFrameId);
    if (this.revealObserver) this.revealObserver.disconnect();
    this.clearSimTimers();
  }

  @HostListener('window:scroll')
  onWindowScroll(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const docHeight =
      document.documentElement.scrollHeight - document.documentElement.clientHeight;
    this.scrollProgress.set(docHeight > 0 ? Math.min(100, (scrollTop / docHeight) * 100) : 0);

    const sections = ['hero', 'skills', 'projects', 'experience', 'contact'];
    for (const id of sections) {
      const el = document.getElementById(id);
      if (el) {
        const rect = el.getBoundingClientRect();
        if (rect.top <= 180 && rect.bottom >= 180) {
          this.activeSection.set(id);
          break;
        }
      }
    }
  }

  @HostListener('window:mousemove', ['$event'])
  onWindowMouseMove(e: MouseEvent): void {
    this.mouse.x = e.clientX;
    this.mouse.y = e.clientY;
  }

  @HostListener('window:resize')
  onWindowResize(): void {
    if (!isPlatformBrowser(this.platformId) || !this.bgCanvasRef) return;
    const canvas = this.bgCanvasRef.nativeElement;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  // Smooth Scroll Navigation
  scrollTo(sectionId: string): void {
    this.mobileMenuOpen.set(false);
    if (!isPlatformBrowser(this.platformId)) return;
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  // Typewriter Loop
  private startTypewriter(): void {
    const current = this.roles[this.roleIdx];
    if (!this.isDeleting) {
      this.charIdx++;
      this.typedRole.set(current.slice(0, this.charIdx));
      if (this.charIdx === current.length) {
        this.isDeleting = true;
        this.typewriterTimer = setTimeout(() => this.startTypewriter(), 1900);
        return;
      }
    } else {
      this.charIdx--;
      this.typedRole.set(current.slice(0, this.charIdx));
      if (this.charIdx === 0) {
        this.isDeleting = false;
        this.roleIdx = (this.roleIdx + 1) % this.roles.length;
      }
    }
    this.typewriterTimer = setTimeout(() => this.startTypewriter(), this.isDeleting ? 32 : 58);
  }

  // Telemetry Count-Up
  private triggerStatsCountUp(): void {
    if (this.statsAnimated) return;
    this.statsAnimated = true;
    const duration = 1200;
    const start = performance.now();

    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const ease = 1 - Math.pow(1 - progress, 3);
      this.statYears.set(Math.round(15 * ease));
      this.statPlatforms.set(Math.round(3 * ease));
      this.statUptime.set((99.9 * ease).toFixed(1));
      this.statSystems.set(Math.round(100 * ease));
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // Interactive CLI Commands
  runCliCommand(raw?: string): void {
    const cmd = (raw ?? this.cliInput).trim();
    if (!cmd) return;

    this.cmdHistory.unshift(cmd);
    this.cmdPointer = -1;
    this.cliInput = '';

    const entries = [...this.cliHistory()];
    entries.push({ prompt: `fronz@bohol:~$ ${cmd}`, text: '', type: 'cmd' });

    const lower = cmd.toLowerCase();
    switch (lower) {
      case 'help':
        entries.push({
          text: 'Available commands: about | stack | projects | ping | matrix | contact | clear',
          type: 'ok',
        });
        break;
      case 'about':
        entries.push({
          text: 'Fronz Mario Sulague — Full-Stack, Android (Kotlin) & iOS (Swift) Engineer based in Tagbilaran City, Bohol, PH.',
          type: 'out',
        });
        break;
      case 'stack':
        entries.push({
          text: 'Frontend: Angular, TypeScript, Tailwind | Mobile: Kotlin, Swift | Backend: PHP/Laravel, FastAPI, MSSQL | APIs: MPAY, AliCloud, SmartTone.',
          type: 'out',
        });
        break;
      case 'projects':
        entries.push({
          text: '4 Featured Systems loaded -> [1] OWTEL Mobile Suite [2] Multi-Region SMS Gateway [3] Retail QR POS [4] MPAY Fintech Portal.',
          type: 'out',
        });
        this.scrollTo('projects');
        break;
      case 'ping':
        entries.push({
          text: 'PONG api.owtelstorecrm (HK): 28ms | PONG pos-node (Tagbilaran): 6ms | Status: 200 OK',
          type: 'ok',
        });
        break;
      case 'matrix':
        this.matrixOverdrive = true;
        entries.push({
          text: 'OVERDRIVE ENABLED: Constellation particle velocity boosted for 6 seconds.',
          type: 'sys',
        });
        setTimeout(() => (this.matrixOverdrive = false), 6000);
        break;
      case 'contact':
        entries.push({ text: 'Scrolling to secure dispatch form...', type: 'ok' });
        this.scrollTo('contact');
        break;
      case 'clear':
        this.cliHistory.set([{ text: 'Terminal buffer cleared.', type: 'sys' }]);
        return;
      default:
        entries.push({
          text: `Command not found: "${cmd}". Try "help", "stack", "ping", or "matrix".`,
          type: 'out',
        });
    }

    this.cliHistory.set(entries.slice(-14));
    setTimeout(() => {
      if (this.cliScrollRef) {
        const el = this.cliScrollRef.nativeElement;
        el.scrollTop = el.scrollHeight;
      }
    }, 20);
  }

  onCliKeydown(event: KeyboardEvent): void {
    if (event.key === 'ArrowUp' && this.cmdHistory.length > 0) {
      event.preventDefault();
      this.cmdPointer = Math.min(this.cmdHistory.length - 1, this.cmdPointer + 1);
      this.cliInput = this.cmdHistory[this.cmdPointer];
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.cmdPointer = Math.max(-1, this.cmdPointer - 1);
      this.cliInput = this.cmdPointer === -1 ? '' : this.cmdHistory[this.cmdPointer];
    }
  }

  // 3D Tilt & Cursor Spotlight Card Handler
  onCardMouseMove(event: MouseEvent): void {
    const card = event.currentTarget as HTMLElement;
    const rect = card.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const rotateX = ((y - centerY) / centerY) * -5;
    const rotateY = ((x - centerX) / centerX) * 5;

    card.style.setProperty('--mx', `${x}px`);
    card.style.setProperty('--my', `${y}px`);
    card.style.transform = `perspective(900px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-3px)`;
  }

  onCardMouseLeave(event: MouseEvent): void {
    const card = event.currentTarget as HTMLElement;
    card.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg) translateY(0px)';
  }

  // Magnetic Button Effect
  onMagneticMove(event: MouseEvent): void {
    const btn = event.currentTarget as HTMLElement;
    const rect = btn.getBoundingClientRect();
    const dx = (event.clientX - (rect.left + rect.width / 2)) * 0.22;
    const dy = (event.clientY - (rect.top + rect.height / 2)) * 0.22;
    btn.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
  }

  onMagneticLeave(event: MouseEvent): void {
    const btn = event.currentTarget as HTMLElement;
    btn.style.transform = 'translate(0px, 0px)';
  }

  // Case Study Modal & Live Packet Simulator
  openProjectModal(project: ProjectItem): void {
    this.activeProject.set(project);
    this.activeFlowStep.set(-1);
    this.totalSimLatency.set(0);
    this.simulatingFlow.set(false);
  }

  closeProjectModal(): void {
    this.clearSimTimers();
    this.activeProject.set(null);
  }

  simulatePacketFlow(): void {
    const proj = this.activeProject();
    if (!proj || this.simulatingFlow()) return;

    this.clearSimTimers();
    this.simulatingFlow.set(true);
    this.activeFlowStep.set(0);
    this.totalSimLatency.set(0);

    let cumulativeDelay = 0;
    let runningLatency = 0;

    proj.flow.forEach((node, idx) => {
      cumulativeDelay += 420;
      const t = setTimeout(() => {
        this.activeFlowStep.set(idx);
        runningLatency += node.latencyMs;
        this.totalSimLatency.set(runningLatency);

        if (idx === proj.flow.length - 1) {
          const doneTimer = setTimeout(() => {
            this.simulatingFlow.set(false);
          }, 500);
          this.simTimers.push(doneTimer);
        }
      }, cumulativeDelay);
      this.simTimers.push(t);
    });
  }

  private clearSimTimers(): void {
    this.simTimers.forEach((t) => clearTimeout(t));
    this.simTimers = [];
  }

  // Resume Download & Clipboard Helpers
  downloadResume(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    const content = `FRONZ MARIO SULAGUE
Full-Stack, Android (Kotlin) & iOS (Swift) Developer
Location: Tagbilaran City, Bohol, Philippines

CORE COMPETENCIES
- Mobile: Kotlin (Android), Swift (iOS / TestFlight), FCM Push, Credential Manager, Sign in with Apple
- Frontend: Angular, TypeScript, Tailwind CSS, Bootstrap, JavaScript, jQuery
- Backend & DB: PHP, Laravel, CodeIgniter, Python FastAPI, Microsoft SQL Server (MSSQL)
- Gateways & AI: MPAY Fintech, SmartToneAPI, SMSAPI, AliCloud Dysmsapi, Ollama Local LLMs

FEATURED PRODUCTION SYSTEMS
1. OWTEL Store Cross-Platform Mobile Suite (HK & Macau)
2. Multi-Region SMS Gateway & Telemetry Console
3. Retail POS & Camera QR Inventory System
4. Cross-Border MPAY Fintech & Commerce Portal
`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Fronz_Mario_Sulague_Resume.txt';
    link.click();
    URL.revokeObjectURL(url);
    this.showToast('Resume summary downloaded.');
  }

  copyText(text: string, label: string): void {
    if (!isPlatformBrowser(this.platformId)) return;
    navigator.clipboard?.writeText(text);
    this.showToast(`${label} copied to clipboard.`);
  }

  submitContactForm(): void {
    if (!this.contactForm.name.trim() || !this.contactForm.email.trim()) return;
    this.formSubmitted.set(true);
    this.showToast('Message dispatched! Fronz will reply shortly.');
  }

  resetContactForm(): void {
    this.contactForm = {
      name: '',
      email: '',
      scope: 'Full-Stack / Angular Web App',
      message: '',
    };
    this.formSubmitted.set(false);
  }

  private showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => {
      if (this.toastMessage() === msg) this.toastMessage.set(null);
    }, 3200);
  }

  // IntersectionObserver for Scroll-Reveal Elements
  private initRevealObserver(): void {
    this.revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
          }
        });
      },
      { threshold: 0.12 }
    );

    document.querySelectorAll('.reveal').forEach((el) => {
      this.revealObserver?.observe(el);
    });
  }

  // Interactive Constellation Background Canvas
  private initCanvas(): void {
    const canvas = this.bgCanvasRef?.nativeElement;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const count = Math.min(72, Math.floor((canvas.width * canvas.height) / 19000));
    const palette = ['#38bdf8', '#34d399', '#818cf8'];

    this.particles = Array.from({ length: count }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 0.55,
      vy: (Math.random() - 0.5) * 0.55,
      radius: Math.random() * 1.8 + 1,
      color: palette[Math.floor(Math.random() * palette.length)],
    }));

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const speedMult = this.matrixOverdrive ? 3.8 : 1;

      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        p.x += p.vx * speedMult;
        p.y += p.vy * speedMult;

        if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
        if (p.y < 0 || p.y > canvas.height) p.vy *= -1;

        // Subtle cursor attraction
        const dxMouse = this.mouse.x - p.x;
        const dyMouse = this.mouse.y - p.y;
        const distMouse = Math.hypot(dxMouse, dyMouse);
        if (distMouse < 180 && distMouse > 1) {
          p.x += (dxMouse / distMouse) * 0.35;
          p.y += (dyMouse / distMouse) * 0.35;
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = this.matrixOverdrive ? '#34d399' : p.color;
        ctx.fill();

        for (let j = i + 1; j < this.particles.length; j++) {
          const q = this.particles[j];
          const dist = Math.hypot(p.x - q.x, p.y - q.y);
          if (dist < 130) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            const alpha = (1 - dist / 130) * (this.matrixOverdrive ? 0.35 : 0.16);
            ctx.strokeStyle = `rgba(56, 189, 248, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      }

      this.animFrameId = requestAnimationFrame(render);
    };

    render();
  }
}