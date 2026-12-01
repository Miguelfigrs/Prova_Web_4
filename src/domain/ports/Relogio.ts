/** Única fonte de "agora" para domínio e aplicação. */
export interface Relogio {
  agora(): Date;
}
