import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { RouterLink } from '@angular/router';
import { Header } from '../../components/header/header';
interface Pillar {
  index: string;
  title: string;
  text: string;
}

interface Goal {
  title: string;
  text: string;
  status: string;
}

@Component({
  selector: 'app-home',
  imports: [MatCardModule, Header, RouterLink],
  templateUrl: './home.html',
  styleUrl: './home.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Home {
  readonly currentYear = new Date().getFullYear();

  readonly pillars: Pillar[] = [
    {
      index: '01',
      title: $localize`Marcas y tostadores`,
      text: $localize`Quién lo tuesta, de dónde viene y su historia. Lo esencial para volver a comprar con criterio.`,
    },
    {
      index: '02',
      title: $localize`Cafés y variedades`,
      text: $localize`Origen, variedad, proceso y notas percibidas. Registro simple, sin jerga innecesaria.`,
    },
    {
      index: '03',
      title: $localize`Formas de preparación`,
      text: $localize`Método, dosis, agua, molienda y tiempo. Parámetros mínimos para repetir una buena taza.`,
    },
    {
      index: '04',
      title: $localize`Registro para compartir`,
      text: $localize`Un formato claro que cualquiera puede replicar y compartir con otros que están empezando.`,
    },
  ];

  readonly goals: Goal[] = [
    {
      title: $localize`Catálogo interactivo`,
      text: $localize`Explorador de marcas, bolsas, variedades y métodos con fichas claras y filtros pensados para principiantes.`,
      status: $localize`Próximamente`,
    },
    {
      title: $localize`Bitácora técnica (Brew Logs)`,
      text: $localize`Diario de cata con dosis, ratio, temperatura y tiempos, más rueda de sabores y notas personales.`,
      status: $localize`Próximamente`,
    },
    {
      title: $localize`Comunidad y recetas`,
      text: $localize`Publica tu receta, comenta la de otros, marca “lo probé” y arma tu lista de cafés por probar.`,
      status: $localize`Próximamente`,
    },
    {
      title: $localize`Progreso y niveles`,
      text: $localize`Niveles desde Aficionado hasta Master Brew, XP por registrar catas e insignias por métodos y orígenes.`,
      status: $localize`Próximamente`,
    },
  ];
}
