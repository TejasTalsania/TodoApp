import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { AppComponent } from './app.component';
import { TodoComponent } from './todo/todo.component';

@NgModule({
  imports: [
    BrowserModule,
    AppComponent,
    TodoComponent
  ],
  bootstrap: [AppComponent]
})
export class AppModule { }
