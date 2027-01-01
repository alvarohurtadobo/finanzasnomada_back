import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Put,
  Post,
} from '@nestjs/common';
import { FxRateInput, FxRatesService } from './fx-rates.service';

@Controller('fx-rates')
export class FxRatesController {
  constructor(private readonly rates: FxRatesService) {}

  @Get()
  findAll() {
    return this.rates.findAll();
  }

  @Post()
  create(@Body() body: FxRateInput) {
    return this.rates.create(body);
  }

  @Put(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() body: FxRateInput) {
    return this.rates.update(id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.rates.remove(id);
  }
}
