--
-- PostgreSQL database dump
--

\restrict 1LSgKPFuxzZmfzYRNagRUNpAFYNbkn3BtgZXXZkUM6rxHsOeDshq42Iy29lPjZV

-- Dumped from database version 17.12
-- Dumped by pg_dump version 17.12

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

ALTER TABLE IF EXISTS ONLY public.product_reviews DROP CONSTRAINT IF EXISTS product_reviews_user_id_fkey;
ALTER TABLE IF EXISTS ONLY public.product_reviews DROP CONSTRAINT IF EXISTS product_reviews_product_id_fkey;
ALTER TABLE IF EXISTS ONLY public.carts DROP CONSTRAINT IF EXISTS carts_user_id_fkey;
ALTER TABLE IF EXISTS ONLY public.cart_items DROP CONSTRAINT IF EXISTS cart_items_product_id_fkey;
ALTER TABLE IF EXISTS ONLY public.cart_items DROP CONSTRAINT IF EXISTS cart_items_cart_id_fkey;
ALTER TABLE IF EXISTS ONLY public.agent_messages DROP CONSTRAINT IF EXISTS agent_messages_user_id_fkey;
ALTER TABLE IF EXISTS ONLY public.users DROP CONSTRAINT IF EXISTS users_pkey;
ALTER TABLE IF EXISTS ONLY public.users DROP CONSTRAINT IF EXISTS users_email_key;
ALTER TABLE IF EXISTS ONLY public.products DROP CONSTRAINT IF EXISTS products_slug_key;
ALTER TABLE IF EXISTS ONLY public.products DROP CONSTRAINT IF EXISTS products_pkey;
ALTER TABLE IF EXISTS ONLY public.product_reviews DROP CONSTRAINT IF EXISTS product_reviews_product_id_user_id_key;
ALTER TABLE IF EXISTS ONLY public.product_reviews DROP CONSTRAINT IF EXISTS product_reviews_pkey;
ALTER TABLE IF EXISTS ONLY public.carts DROP CONSTRAINT IF EXISTS carts_user_id_key;
ALTER TABLE IF EXISTS ONLY public.carts DROP CONSTRAINT IF EXISTS carts_pkey;
ALTER TABLE IF EXISTS ONLY public.cart_items DROP CONSTRAINT IF EXISTS cart_items_pkey;
ALTER TABLE IF EXISTS ONLY public.cart_items DROP CONSTRAINT IF EXISTS cart_items_cart_id_product_id_key;
ALTER TABLE IF EXISTS ONLY public.agent_messages DROP CONSTRAINT IF EXISTS agent_messages_pkey;
ALTER TABLE IF EXISTS public.users ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.products ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.product_reviews ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.carts ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.cart_items ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.agent_messages ALTER COLUMN id DROP DEFAULT;
DROP SEQUENCE IF EXISTS public.users_id_seq;
DROP TABLE IF EXISTS public.users;
DROP SEQUENCE IF EXISTS public.products_id_seq;
DROP TABLE IF EXISTS public.products;
DROP SEQUENCE IF EXISTS public.product_reviews_id_seq;
DROP TABLE IF EXISTS public.product_reviews;
DROP SEQUENCE IF EXISTS public.carts_id_seq;
DROP TABLE IF EXISTS public.carts;
DROP SEQUENCE IF EXISTS public.cart_items_id_seq;
DROP TABLE IF EXISTS public.cart_items;
DROP SEQUENCE IF EXISTS public.agent_messages_id_seq;
DROP TABLE IF EXISTS public.agent_messages;
SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: agent_messages; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.agent_messages (
    id integer NOT NULL,
    user_id integer NOT NULL,
    role character varying(20) NOT NULL,
    content text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT agent_messages_role_check CHECK (((role)::text = ANY ((ARRAY['user'::character varying, 'model'::character varying])::text[])))
);


--
-- Name: agent_messages_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.agent_messages_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: agent_messages_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.agent_messages_id_seq OWNED BY public.agent_messages.id;


--
-- Name: cart_items; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.cart_items (
    id integer NOT NULL,
    cart_id integer NOT NULL,
    product_id integer NOT NULL,
    quantity integer NOT NULL,
    CONSTRAINT cart_items_quantity_check CHECK ((quantity > 0))
);


--
-- Name: cart_items_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.cart_items_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: cart_items_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.cart_items_id_seq OWNED BY public.cart_items.id;


--
-- Name: carts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.carts (
    id integer NOT NULL,
    user_id integer NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: carts_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.carts_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: carts_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.carts_id_seq OWNED BY public.carts.id;


--
-- Name: product_reviews; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.product_reviews (
    id integer NOT NULL,
    product_id integer NOT NULL,
    user_id integer NOT NULL,
    rating numeric(2,1) NOT NULL,
    comment text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT product_reviews_rating_check CHECK (((rating >= 0.5) AND (rating <= 5.0)))
);


--
-- Name: product_reviews_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.product_reviews_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: product_reviews_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.product_reviews_id_seq OWNED BY public.product_reviews.id;


--
-- Name: products; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.products (
    id integer NOT NULL,
    name character varying(180) NOT NULL,
    slug character varying(200) NOT NULL,
    description text NOT NULL,
    price numeric(10,2) NOT NULL,
    stock_qty integer DEFAULT 0 NOT NULL,
    category character varying(80) NOT NULL,
    attributes jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    image_url text,
    sold_count integer DEFAULT 0 NOT NULL,
    CONSTRAINT products_price_check CHECK ((price >= (0)::numeric)),
    CONSTRAINT products_stock_qty_check CHECK ((stock_qty >= 0))
);


--
-- Name: products_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.products_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: products_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.products_id_seq OWNED BY public.products.id;


--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id integer NOT NULL,
    name character varying(120) NOT NULL,
    email character varying(160) NOT NULL,
    password_hash text NOT NULL,
    role character varying(20) DEFAULT 'customer'::character varying NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    avatar_url text,
    bio text
);


--
-- Name: users_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.users_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: users_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.users_id_seq OWNED BY public.users.id;


--
-- Name: agent_messages id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.agent_messages ALTER COLUMN id SET DEFAULT nextval('public.agent_messages_id_seq'::regclass);


--
-- Name: cart_items id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cart_items ALTER COLUMN id SET DEFAULT nextval('public.cart_items_id_seq'::regclass);


--
-- Name: carts id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.carts ALTER COLUMN id SET DEFAULT nextval('public.carts_id_seq'::regclass);


--
-- Name: product_reviews id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_reviews ALTER COLUMN id SET DEFAULT nextval('public.product_reviews_id_seq'::regclass);


--
-- Name: products id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.products ALTER COLUMN id SET DEFAULT nextval('public.products_id_seq'::regclass);


--
-- Name: users id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users ALTER COLUMN id SET DEFAULT nextval('public.users_id_seq'::regclass);


--
-- Data for Name: products; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.products (id, name, slug, description, price, stock_qty, category, attributes, created_at, image_url, sold_count) FROM stdin;
1	AMD Ryzen 5 7600	amd-ryzen-5-7600	Processador 6-Core, 12-Threads, AM5, 5.1GHz Boost.	1399.90	12	processadores	{"tdp": "65W", "cores": 6, "socket": "AM5", "threads": 12}	2026-12-27 00:59:33.669002+00	/images/ryzen-5-7600.jpg	49
2	AMD Ryzen 7 7800X3D	amd-ryzen-7-7800x3d	Processador gamer 8-Core com 3D V-Cache, AM5.	2699.90	6	processadores	{"tdp": "120W", "cores": 8, "socket": "AM5", "threads": 16}	2026-12-27 00:59:33.669002+00	/images/ryzen-7-7800x3d.jpg	86
3	Intel Core i5-14400F	intel-core-i5-14400f	Processador 10-Core, LGA 1700, ótimo custo-benefício.	1199.00	15	processadores	{"tdp": "65W", "cores": 10, "socket": "LGA1700", "threads": 16}	2026-12-27 00:59:33.669002+00	/images/i5-14400f.jpg	123
4	Placa-Mãe B650M AM5 DDR5	placa-mae-b650m-am5-ddr5	Chipset B650, formato Micro-ATX, suporte a DDR5 e PCIe 4.0.	899.90	10	placas-mae	{"socket": "AM5", "ramType": "DDR5", "formFactor": "mATX"}	2026-12-27 00:59:33.669002+00	/images/b650m-am5.jpg	160
5	Placa-Mãe B760M LGA 1700 DDR5	placa-mae-b760m-lga1700-ddr5	Chipset B760, formato Micro-ATX, suporte a DDR5.	849.90	8	placas-mae	{"socket": "LGA1700", "ramType": "DDR5", "formFactor": "mATX"}	2026-12-27 00:59:33.669002+00	/images/b760m-lga1700.jpg	28
19	Teclado Mecânico Redragon Kumara	teclado-mecanico-redragon-kumara	Formato TKL compacto em layout ABNT2 com switches mecânicos substituíveis.	219.90	30	teclados	{"layout": "ABNT2", "switch": "Outemu Brown", "conexao": "USB-C", "formato": "TKL"}	2026-12-29 22:25:26.914411+00	/images/teclado-mecanico-redragon-kumara.webp	39
20	Teclado Mecânico Akko 5075B Plus	teclado-akko-5075b-plus	Teclado 75% gasket mount sem fio com RGB e hot-swap.	499.90	14	teclados	{"switch": "Cream Yellow", "conexao": "Tri-mode", "formato": "75%"}	2026-12-29 22:25:26.914411+00	/images/teclado-akko-5075b-plus.webp	76
22	Mouse Gamer Attack Shark X3	mouse-attack-shark-x3	Mouse ultraleve de 49g sem fio com sensor PAW3395 de 26000 DPI.	249.90	20	mouses	{"dpi": 26000, "peso": "49g", "conexao": "Sem fio 2.4GHz / BT"}	2026-12-29 22:25:26.914411+00	/images/Mouse Gamer Attack Shark X3.webp	150
25	Mesa Gamer Mancer 120cm	mesa-gamer-mancer-120cm	Mesa compacta com tampo em MDF de 15mm, passa-cabos e pés em aço.	399.90	9	mesas	{"largura": "120cm", "material": "MDF + Aco", "profundidade": "60cm"}	2026-12-29 22:25:26.914411+00	/images/Mesa Gamer Mancer 120cm.webp	92
27	HD Seagate Barracuda 1TB 7200RPM	hd-seagate-barracuda-1tb-7200rpm	Disco r?gido SATA III de 3.5" com 64MB de cache para jogos e arquivos.	289.90	20	armazenamento	{"rpm": 7200, "tipo": "HD", "formato": "3.5", "interface": "SATA III", "capacidade": "1TB"}	2026-12-29 22:26:21.288233+00	/images/HD Seagate Barracuda 1TB 7200RPM.webp	166
28	HD WD Blue 2TB 7200RPM	hd-wd-blue-2tb-7200rpm	HD interno confi?vel de 2TB com 256MB de cache para armazenamento em massa.	399.90	15	armazenamento	{"rpm": 7200, "tipo": "HD", "formato": "3.5", "interface": "SATA III", "capacidade": "2TB"}	2026-12-29 22:26:21.288233+00	/images/HD WD Blue 2TB 7200RPM.webp	34
26	Mesa Escritório Setup 150cm	mesa-setup-150cm	Tampo amplo de 150x65cm ideal para dois monitores e gabinete em cima da mesa.	549.90	6	mesas	{"largura": "150cm", "material": "MDP 25mm + Aco", "profundidade": "65cm"}	2026-12-29 22:25:26.914411+00	/images/mesa-setup-150cm.webp	129
6	RTX 4060 8GB GDDR6	rtx-4060-8gb-gddr6	Placa de vídeo ideal para 1080p com DLSS 3 e Ray Tracing.	1999.90	9	placas-de-video	{"vram": "8GB", "memoryType": "GDDR6", "recommendedPsu": "550W"}	2026-12-27 00:59:33.669002+00	/images/rtx-4060.jpg	65
7	RTX 5060 Ti 16GB	rtx-5060-ti-16gb	Placa de vídeo para 1080p/1440p e tarefas de IA com 16GB VRAM.	3299.90	4	placas-de-video	{"vram": "16GB", "memoryType": "GDDR7", "recommendedPsu": "650W"}	2026-12-27 00:59:33.669002+00	/images/rtx-5060-ti.jpg	102
8	RX 7600 8GB GDDR6	rx-7600-8gb-gddr6	Placa de vídeo AMD com excelente desempenho em 1080p.	1749.90	11	placas-de-video	{"vram": "8GB", "memoryType": "GDDR6", "recommendedPsu": "550W"}	2026-12-27 00:59:33.669002+00	/images/rx-7600.jpg	139
9	Memória RAM 16GB (2x8GB) DDR5 5600MHz	ram-16gb-ddr5-5600	Kit dual-channel DDR5 para plataformas modernas.	429.90	20	memorias	{"speed": "5600MHz", "ramType": "DDR5", "capacity": "16GB"}	2026-12-27 00:59:33.669002+00	/images/ram-16gb-ddr5.jpg	176
10	Memória RAM 32GB (2x16GB) DDR5 6000MHz	ram-32gb-ddr5-6000	Kit dual-channel 32GB de alta performance.	749.90	14	memorias	{"speed": "6000MHz", "ramType": "DDR5", "capacity": "32GB"}	2026-12-27 00:59:33.669002+00	/images/ram-32gb-ddr5.jpg	44
11	SSD NVMe 1TB PCIe 4.0	ssd-nvme-1tb-pcie4	Leitura de até 5000MB/s, formato M.2 2280.	389.90	25	armazenamento	{"capacity": "1TB", "interface": "NVMe PCIe 4.0"}	2026-12-27 00:59:33.669002+00	/images/ssd-nvme-1tb.jpg	81
12	Fonte 650W 80 Plus Bronze	fonte-650w-80plus-bronze	Fonte ATX com PFC ativo e cabos pretos.	329.90	18	fontes	{"wattage": "650W", "efficiency": "80 Plus Bronze"}	2026-12-27 00:59:33.669002+00	/images/fonte-650w.jpg	118
15	Gabinete Gamer Montech Air 903 Max	gabinete-montech-air-903-max	Mid-tower com frente mesh para alto fluxo de ar e 4 fans inclusas.	389.90	12	gabinetes	{"formato": "Mid Tower", "lateral": "Vidro Temperado", "placa_mae": "ATX/mATX/ITX", "fans_inclusas": 4}	2026-12-29 22:25:26.914411+00	/images/Gabinete Gamer Montech Air 903 Max.webp	60
14	Water Cooler Rise Mode 240mm	water-cooler-rise-mode-240mm	Refrigeração líquida ARGB de 240mm para alto desempenho térmico.	279.90	15	coolers	{"rgb": "ARGB", "tipo": "Water Cooler", "socket": "AM4/AM5/LGA1700", "radiador": "240mm"}	2026-12-29 22:25:26.914411+00	/images/Water Cooler Rise Mode 240mm.webp	23
18	Monitor AOC Hero 27" QHD 155Hz	monitor-aoc-hero-27-qhd-155hz	Tela 2K (1440p) com 155Hz e 1ms ideal para jogos competitivos e imersivos.	1499.90	10	monitores	{"painel": "VA", "tamanho": "27", "taxa_hz": 155, "resolucao": "2560x1440"}	2026-12-29 22:25:26.914411+00	/images/Monitor AOC Hero 27 QHD 155Hz.webp	171
16	Gabinete Aquário NZXT H6 Flow	gabinete-nzxt-h6-flow	Design panorâmico de câmara dupla com excelente organização de cabos.	699.90	8	gabinetes	{"formato": "Mid Tower Aquario", "lateral": "Vidro Temperado", "placa_mae": "ATX/mATX/ITX"}	2026-12-29 22:25:26.914411+00	/images/gabinete-nzxt-h6-flow.webp	97
17	Monitor LG UltraGear 24" 180Hz	monitor-lg-ultragear-24-180hz	Monitor IPS Full HD com 1ms GtG, HDR10 e compatível com G-Sync/FreeSync.	899.90	18	monitores	{"painel": "IPS", "tamanho": "24", "taxa_hz": 180, "resolucao": "1920x1080"}	2026-12-29 22:25:26.914411+00	/images/Monitor LG UltraGear 24 180Hz.webp	134
13	Air Cooler DeepCool AK400	air-cooler-deepcool-ak400	Cooler torre para CPU com 4 heatpipes e fan de 120mm silencioso.	189.90	25	coolers	{"fan": "120mm", "tdp": "220W", "tipo": "Air Cooler", "socket": "AM4/AM5/LGA1700"}	2026-12-29 22:25:26.914411+00	/images/air-cooler-deepcool-ak400.webp	155
23	Mousepad Speed Extra Grande 90x40	mousepad-speed-extra-grande-90x40	Superfície speed em tecido microtexturizado com base emborrachada.	69.90	40	mousepads	{"dimensoes": "900x400mm", "espessura": "3mm", "superficie": "Speed"}	2026-12-29 22:25:26.914411+00	/images/Mousepad Speed Extra Grande 90x40.webp	18
21	Mouse Gamer Logitech G203	mouse-logitech-g203	Sensor de 8000 DPI com iluminação RGB e 6 botões programáveis.	139.90	35	mouses	{"dpi": 8000, "peso": "85g", "conexao": "Com fio"}	2026-12-29 22:25:26.914411+00	/images/Mouse Gamer Logitech G203.webp	113
24	Mousepad Logitech G640	mousepad-logitech-g640	Mousepad grande de atrito moderado focado em controle e precisão.	169.90	16	mousepads	{"dimensoes": "460x400mm", "espessura": "3mm", "superficie": "Control"}	2026-12-29 22:25:26.914411+00	/images/Mousepad Logitech G640.webp	55
\.


--
-- Name: agent_messages_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.agent_messages_id_seq', 8, true);


--
-- Name: cart_items_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.cart_items_id_seq', 5, true);


--
-- Name: carts_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.carts_id_seq', 4, true);


--
-- Name: product_reviews_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.product_reviews_id_seq', 84, true);


--
-- Name: products_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.products_id_seq', 28, true);


--
-- Name: users_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.users_id_seq', 5, true);


--
-- Name: agent_messages agent_messages_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.agent_messages
    ADD CONSTRAINT agent_messages_pkey PRIMARY KEY (id);


--
-- Name: cart_items cart_items_cart_id_product_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cart_items
    ADD CONSTRAINT cart_items_cart_id_product_id_key UNIQUE (cart_id, product_id);


--
-- Name: cart_items cart_items_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cart_items
    ADD CONSTRAINT cart_items_pkey PRIMARY KEY (id);


--
-- Name: carts carts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.carts
    ADD CONSTRAINT carts_pkey PRIMARY KEY (id);


--
-- Name: carts carts_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.carts
    ADD CONSTRAINT carts_user_id_key UNIQUE (user_id);


--
-- Name: product_reviews product_reviews_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_reviews
    ADD CONSTRAINT product_reviews_pkey PRIMARY KEY (id);


--
-- Name: product_reviews product_reviews_product_id_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_reviews
    ADD CONSTRAINT product_reviews_product_id_user_id_key UNIQUE (product_id, user_id);


--
-- Name: products products_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_pkey PRIMARY KEY (id);


--
-- Name: products products_slug_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_slug_key UNIQUE (slug);


--
-- Name: users users_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key UNIQUE (email);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: agent_messages agent_messages_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.agent_messages
    ADD CONSTRAINT agent_messages_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: cart_items cart_items_cart_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cart_items
    ADD CONSTRAINT cart_items_cart_id_fkey FOREIGN KEY (cart_id) REFERENCES public.carts(id) ON DELETE CASCADE;


--
-- Name: cart_items cart_items_product_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cart_items
    ADD CONSTRAINT cart_items_product_id_fkey FOREIGN KEY (product_id) REFERENCES public.products(id) ON DELETE CASCADE;


--
-- Name: carts carts_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.carts
    ADD CONSTRAINT carts_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: product_reviews product_reviews_product_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_reviews
    ADD CONSTRAINT product_reviews_product_id_fkey FOREIGN KEY (product_id) REFERENCES public.products(id) ON DELETE CASCADE;


--
-- Name: product_reviews product_reviews_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_reviews
    ADD CONSTRAINT product_reviews_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict 1LSgKPFuxzZmfzYRNagRUNpAFYNbkn3BtgZXXZkUM6rxHsOeDshq42Iy29lPjZV

