import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import {
  CreateCurrencyInput,
  CurrenciesService,
  UpdateCurrencyInput,
} from './currencies.service';

@Controller('currencies')
export class CurrenciesController {
  constructor(private readonly currencies: CurrenciesService) {}

  @Get()
  findAll() {
    return this.currencies.findAll();
  }

  @Post()
  create(@Body() body: CreateCurrencyInput) {
    return this.currencies.create(body);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: UpdateCurrencyInput,
  ) {
    return this.currencies.update(id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.currencies.remove(id);
  }
}
