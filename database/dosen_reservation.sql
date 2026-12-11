--
-- PostgreSQL database dump
--

\restrict 2nlZYvgaYeES1u32Is3eOCjvC2tawOPioVJSyilaVjgxxKD1c6a6C9tcbAJb3O4

-- Dumped from database version 18.6
-- Dumped by pg_dump version 18.6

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

--
-- Name: AccountStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."AccountStatus" AS ENUM (
    'active',
    'inactive'
);


--
-- Name: AvailabilityStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."AvailabilityStatus" AS ENUM (
    'open',
    'booked',
    'closed'
);


--
-- Name: MeetingType; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."MeetingType" AS ENUM (
    'offline',
    'online'
);


--
-- Name: ReservationStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."ReservationStatus" AS ENUM (
    'pending',
    'approved',
    'rejected',
    'cancelled',
    'completed'
);


--
-- Name: UserRole; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."UserRole" AS ENUM (
    'student',
    'lecturer',
    'admin'
);


--
-- Name: set_updated_at(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.set_updated_at() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: Availability; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Availability" (
    id integer NOT NULL,
    "lecturerId" integer NOT NULL,
    date timestamp(3) without time zone NOT NULL,
    "startTime" text NOT NULL,
    "endTime" text NOT NULL,
    status public."AvailabilityStatus" DEFAULT 'open'::public."AvailabilityStatus" NOT NULL
);


--
-- Name: Availability_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public."Availability_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: Availability_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public."Availability_id_seq" OWNED BY public."Availability".id;


--
-- Name: Lecturer; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Lecturer" (
    id integer NOT NULL,
    "userId" integer NOT NULL,
    "lecturerNumber" text NOT NULL,
    department text NOT NULL,
    "studyProgram" text NOT NULL,
    "academicTitle" text NOT NULL,
    bio text
);


--
-- Name: Lecturer_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public."Lecturer_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: Lecturer_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public."Lecturer_id_seq" OWNED BY public."Lecturer".id;


--
-- Name: Notification; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Notification" (
    id integer NOT NULL,
    "userId" integer NOT NULL,
    message text NOT NULL,
    "isRead" boolean DEFAULT false NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: Notification_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public."Notification_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: Notification_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public."Notification_id_seq" OWNED BY public."Notification".id;


--
-- Name: Reservation; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Reservation" (
    id integer NOT NULL,
    "studentId" integer NOT NULL,
    "availabilityId" integer NOT NULL,
    purpose text NOT NULL,
    "meetingType" public."MeetingType" NOT NULL,
    status public."ReservationStatus" DEFAULT 'pending'::public."ReservationStatus" NOT NULL,
    notes text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


--
-- Name: ReservationLog; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."ReservationLog" (
    id integer NOT NULL,
    "reservationId" integer NOT NULL,
    "changedById" integer NOT NULL,
    "fromStatus" public."ReservationStatus",
    "toStatus" public."ReservationStatus" NOT NULL,
    note text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: ReservationLog_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public."ReservationLog_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: ReservationLog_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public."ReservationLog_id_seq" OWNED BY public."ReservationLog".id;


--
-- Name: Reservation_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public."Reservation_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: Reservation_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public."Reservation_id_seq" OWNED BY public."Reservation".id;


--
-- Name: Student; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Student" (
    id integer NOT NULL,
    "userId" integer NOT NULL,
    "studentNumber" text NOT NULL,
    department text NOT NULL,
    "studyProgram" text NOT NULL,
    "academicYear" integer NOT NULL
);


--
-- Name: Student_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public."Student_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: Student_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public."Student_id_seq" OWNED BY public."Student".id;


--
-- Name: User; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."User" (
    id integer NOT NULL,
    email text NOT NULL,
    "passwordHash" text NOT NULL,
    name text NOT NULL,
    role public."UserRole" NOT NULL,
    status public."AccountStatus" DEFAULT 'active'::public."AccountStatus" NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


--
-- Name: User_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public."User_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: User_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public."User_id_seq" OWNED BY public."User".id;


--
-- Name: Availability id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Availability" ALTER COLUMN id SET DEFAULT nextval('public."Availability_id_seq"'::regclass);


--
-- Name: Lecturer id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Lecturer" ALTER COLUMN id SET DEFAULT nextval('public."Lecturer_id_seq"'::regclass);


--
-- Name: Notification id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Notification" ALTER COLUMN id SET DEFAULT nextval('public."Notification_id_seq"'::regclass);


--
-- Name: Reservation id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Reservation" ALTER COLUMN id SET DEFAULT nextval('public."Reservation_id_seq"'::regclass);


--
-- Name: ReservationLog id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."ReservationLog" ALTER COLUMN id SET DEFAULT nextval('public."ReservationLog_id_seq"'::regclass);


--
-- Name: Student id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Student" ALTER COLUMN id SET DEFAULT nextval('public."Student_id_seq"'::regclass);


--
-- Name: User id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."User" ALTER COLUMN id SET DEFAULT nextval('public."User_id_seq"'::regclass);


--
-- Data for Name: Availability; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."Availability" (id, "lecturerId", date, "startTime", "endTime", status) FROM stdin;
2	1	2026-12-13 00:00:00	10:00	11:00	open
3	1	2026-12-13 00:00:00	09:00	10:00	open
4	2	2026-12-15 00:00:00	09:00	10:00	open
1	1	2026-12-14 00:00:00	13:00	14:00	booked
\.


--
-- Data for Name: Lecturer; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."Lecturer" (id, "userId", "lecturerNumber", department, "studyProgram", "academicTitle", bio) FROM stdin;
1	2	D001	Informatika	Teknik Informatika	Dr., M.Kom.	Rekayasa perangkat lunak
2	3	D002	Informatika	Sistem Informasi	M.T.	Basis data dan jaringan
\.


--
-- Data for Name: Notification; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."Notification" (id, "userId", message, "isRead", "createdAt") FROM stdin;
1	2	Permintaan konsultasi baru dari Budi Santoso	f	2026-12-11 19:15:15.477
2	4	Reservasi #1 disetujui oleh Dr. Andi Pratama	f	2026-12-11 19:16:59.904
\.


--
-- Data for Name: Reservation; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."Reservation" (id, "studentId", "availabilityId", purpose, "meetingType", status, notes, "createdAt", "updatedAt") FROM stdin;
1	4	1	Bimbingan skripsi bab 2	offline	approved	Membawa draft	2026-12-11 19:15:15.477	2026-12-11 19:16:59.904
\.


--
-- Data for Name: ReservationLog; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."ReservationLog" (id, "reservationId", "changedById", "fromStatus", "toStatus", note, "createdAt") FROM stdin;
1	1	4	\N	pending	\N	2026-12-11 19:15:15.477
2	1	2	pending	approved	Silakan datang ke ruang dosen	2026-12-11 19:16:59.904
\.


--
-- Data for Name: Student; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."Student" (id, "userId", "studentNumber", department, "studyProgram", "academicYear") FROM stdin;
1	4	M001	Informatika	Teknik Informatika	2023
2	5	M002	Informatika	Teknik Informatika	2023
\.


--
-- Data for Name: User; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."User" (id, email, "passwordHash", name, role, status, "createdAt", "updatedAt") FROM stdin;
1	backend-check-639275818952358579@example.com	$2b$12$j2gEYFhD97oKL94YxYXc7uV25ATsPkkH7AZHszHjj5UxOa3cPCo/C	Backend Check	student	active	2026-10-14 13:38:15.674	2026-10-14 13:38:15.674
2	dosen1@kampus.ac.id	$2b$10$4yMgPJJK2z4jnxaUjOH5MeClsmx5P3S3znRfTnqqCgQqujnc.aCNq	Dr. Andi Pratama	lecturer	active	2026-12-11 18:22:03.805	2026-12-11 18:59:54.388
3	dosen2@kampus.ac.id	$2b$10$iTPCMOKyF.O77ND4I2QEWuR1AN1nLrtYMFAHONetb0KdK1cfBbqlm	Sari Wulandari, M.T.	lecturer	active	2026-12-11 18:22:03.805	2026-12-11 18:59:54.46
4	mhs1@kampus.ac.id	$2b$10$QTy.KltE9VppKS5yXcypxOrykK20Q.thRxDmsUSFtLO9uddnHLMNS	Budi Santoso	student	active	2026-12-11 18:22:03.805	2026-12-11 18:59:54.53
5	mhs2@kampus.ac.id	$2b$10$jjqV.mgA9eVCU8J6BWE1Ke5Qr3OPxZ/hJGLPrdMrqK2KWns7dkDTi	Citra Lestari	student	active	2026-12-11 18:22:03.805	2026-12-11 18:59:54.601
\.


--
-- Name: Availability_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public."Availability_id_seq"', 4, true);


--
-- Name: Lecturer_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public."Lecturer_id_seq"', 2, true);


--
-- Name: Notification_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public."Notification_id_seq"', 2, true);


--
-- Name: ReservationLog_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public."ReservationLog_id_seq"', 2, true);


--
-- Name: Reservation_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public."Reservation_id_seq"', 1, true);


--
-- Name: Student_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public."Student_id_seq"', 2, true);


--
-- Name: User_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public."User_id_seq"', 5, true);


--
-- Name: Availability Availability_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Availability"
    ADD CONSTRAINT "Availability_pkey" PRIMARY KEY (id);


--
-- Name: Lecturer Lecturer_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Lecturer"
    ADD CONSTRAINT "Lecturer_pkey" PRIMARY KEY (id);


--
-- Name: Notification Notification_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Notification"
    ADD CONSTRAINT "Notification_pkey" PRIMARY KEY (id);


--
-- Name: ReservationLog ReservationLog_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."ReservationLog"
    ADD CONSTRAINT "ReservationLog_pkey" PRIMARY KEY (id);


--
-- Name: Reservation Reservation_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Reservation"
    ADD CONSTRAINT "Reservation_pkey" PRIMARY KEY (id);


--
-- Name: Student Student_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Student"
    ADD CONSTRAINT "Student_pkey" PRIMARY KEY (id);


--
-- Name: User User_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."User"
    ADD CONSTRAINT "User_pkey" PRIMARY KEY (id);


--
-- Name: Availability_lecturerId_date_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Availability_lecturerId_date_idx" ON public."Availability" USING btree ("lecturerId", date);


--
-- Name: Lecturer_lecturerNumber_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "Lecturer_lecturerNumber_key" ON public."Lecturer" USING btree ("lecturerNumber");


--
-- Name: Lecturer_userId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "Lecturer_userId_key" ON public."Lecturer" USING btree ("userId");


--
-- Name: Notification_userId_isRead_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Notification_userId_isRead_idx" ON public."Notification" USING btree ("userId", "isRead");


--
-- Name: Reservation_active_slot_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "Reservation_active_slot_key" ON public."Reservation" USING btree ("availabilityId") WHERE (status = ANY (ARRAY['pending'::public."ReservationStatus", 'approved'::public."ReservationStatus"]));


--
-- Name: Reservation_availabilityId_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Reservation_availabilityId_status_idx" ON public."Reservation" USING btree ("availabilityId", status);


--
-- Name: Reservation_studentId_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Reservation_studentId_status_idx" ON public."Reservation" USING btree ("studentId", status);


--
-- Name: Student_studentNumber_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "Student_studentNumber_key" ON public."Student" USING btree ("studentNumber");


--
-- Name: Student_userId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "Student_userId_key" ON public."Student" USING btree ("userId");


--
-- Name: User_email_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "User_email_key" ON public."User" USING btree (email);


--
-- Name: Availability Availability_lecturerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Availability"
    ADD CONSTRAINT "Availability_lecturerId_fkey" FOREIGN KEY ("lecturerId") REFERENCES public."Lecturer"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Lecturer Lecturer_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Lecturer"
    ADD CONSTRAINT "Lecturer_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Notification Notification_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Notification"
    ADD CONSTRAINT "Notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: ReservationLog ReservationLog_changedById_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."ReservationLog"
    ADD CONSTRAINT "ReservationLog_changedById_fkey" FOREIGN KEY ("changedById") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: ReservationLog ReservationLog_reservationId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."ReservationLog"
    ADD CONSTRAINT "ReservationLog_reservationId_fkey" FOREIGN KEY ("reservationId") REFERENCES public."Reservation"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Reservation Reservation_availabilityId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Reservation"
    ADD CONSTRAINT "Reservation_availabilityId_fkey" FOREIGN KEY ("availabilityId") REFERENCES public."Availability"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: Reservation Reservation_studentId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Reservation"
    ADD CONSTRAINT "Reservation_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: Student Student_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Student"
    ADD CONSTRAINT "Student_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict 2nlZYvgaYeES1u32Is3eOCjvC2tawOPioVJSyilaVjgxxKD1c6a6C9tcbAJb3O4

