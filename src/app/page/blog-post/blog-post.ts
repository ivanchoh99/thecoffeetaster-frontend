import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { SafeHtml } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';

import { Header } from '../../components/header/header';
import { ContentService } from '../../services/content.service';

@Component({
  selector: 'app-blog-post',
  imports: [Header, RouterLink],
  templateUrl: './blog-post.html',
  styleUrl: './blog-post.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BlogPost {
  protected readonly content = inject(ContentService);

  /** Slug de la ruta `blog/:slug`, enlazado con `withComponentInputBinding`. */
  readonly slug = input.required<string>();

  /** HTML resuelto por `postHtmlResolver` antes de activar la ruta. */
  readonly postHtml = input<SafeHtml | null>(null);

  protected readonly post = computed(() => this.content.getPost(this.slug()));

  protected readonly related = computed(() => {
    const post = this.post();
    return post ? this.content.getRelatedCoffees(post) : [];
  });
}
