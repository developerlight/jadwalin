import * as z from "zod";
import { id } from "zod/locales";

/** Pesan bawaan Zod dalam bahasa Indonesia, untuk isian yang tidak punya pesan sendiri. */
z.config(id());
