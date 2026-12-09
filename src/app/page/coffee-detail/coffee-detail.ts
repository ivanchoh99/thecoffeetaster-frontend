import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { Header } from '../../components/header/header';
import { CoffeeRecipe } from '../../models/coffee-content.model';
import { CopCurrency } from '../../pipes/cop-currency.pipe';
import { ContentService } from '../../services/content.service';

@Component({
  selector: 'app-coffee-detail',
  imports: [Header, RouterLink, CopCurrency],
  templateUrl: './coffee-detail.html',
  styleUrl: './coffee-detail.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CoffeeDetail {
  protected readonly content = inject(ContentService);

  /** Slug de la ruta `cafes/:slug`, enlazado con `withComponentInputBinding`. */
  readonly slug = input.required<string>();

  protected readonly coffee = computed(() => this.content.getCoffee(this.slug()));
  protected readonly recipes = computed(() =>
    this.content.getRecipesForCoffee(this.slug()),
  );

  protected metrics(recipe: CoffeeRecipe) {
    return this.content.brewMetrics(recipe);
  }
}
